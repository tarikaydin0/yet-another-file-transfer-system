use std::sync::Arc;

use axum::extract::ws::{Message, WebSocket};
use axum::extract::{Query, State, WebSocketUpgrade};
use axum::response::IntoResponse;
use futures::{SinkExt, StreamExt};
use serde::Deserialize;
use tokio::sync::broadcast;
use tracing::{info, warn};
use uuid::Uuid;

use yafts_core::{
    ClientMessage, DeviceId, DeviceInfo, FileMetadata, ServerMessage,
};
use yafts_pool::PoolEvent;

use crate::state::AppState;

#[derive(Deserialize)]
pub struct WsQuery {
    pub token: Option<String>,
    pub device_name: Option<String>,
}

/// WebSocket upgrade handler.
pub async fn ws_handler(
    ws: WebSocketUpgrade,
    Query(query): Query<WsQuery>,
    State(state): State<AppState>,
) -> impl IntoResponse {
    // Validate token
    if let Some(ref token) = query.token {
        if !state.token_manager.validate(token) {
            warn!("WebSocket connection rejected: invalid token");
            return (axum::http::StatusCode::UNAUTHORIZED, "Invalid token").into_response();
        }
    }

    let device_name = query
        .device_name
        .unwrap_or_else(|| format!("Device-{}", &Uuid::new_v4().to_string()[..6]));

    ws.on_upgrade(move |socket| handle_ws_connection(socket, state, device_name))
        .into_response()
}

/// Handle an individual WebSocket connection.
async fn handle_ws_connection(socket: WebSocket, state: AppState, device_name: String) {
    let (mut sender, mut receiver) = socket.split();

    // Register device
    let device = DeviceInfo::new(
        device_name.clone(),
        String::new(), // IP will be filled from connection context
        state.port,
    );
    let device_id = device.device_id;
    state.session.add_device(device.clone());

    info!(%device_id, %device_name, "WebSocket client connected");

    // Send initial session info
    let session_info = ServerMessage::SessionInfo {
        session_id: state.session.session_id(),
        device_id,
        device_name: device_name.clone(),
    };
    if let Ok(json) = serde_json::to_string(&session_info) {
        let _ = sender.send(Message::Text(json.into())).await;
    }

    // Send pool snapshot
    let pool_snapshot = ServerMessage::PoolUpdated {
        files: state.pool.snapshot(),
    };
    if let Ok(json) = serde_json::to_string(&pool_snapshot) {
        let _ = sender.send(Message::Text(json.into())).await;
    }

    // Send device snapshot
    let device_snapshot = ServerMessage::DevicesUpdated {
        devices: state.session.get_client_devices(),
    };
    if let Ok(json) = serde_json::to_string(&device_snapshot) {
        let _ = sender.send(Message::Text(json.into())).await;
    }

    // Subscribe to pool events
    let mut event_rx = state.event_bus.subscribe();

    // Spawn task to forward pool events to this client
    let sender = Arc::new(tokio::sync::Mutex::new(sender));
    let sender_clone = sender.clone();

    let event_task = tokio::spawn(async move {
        loop {
            match event_rx.recv().await {
                Ok(event) => {
                    let msg = event_to_server_message(event);
                    if let Ok(json) = serde_json::to_string(&msg) {
                        let mut s = sender_clone.lock().await;
                        if s.send(Message::Text(json.into())).await.is_err() {
                            break;
                        }
                    }
                }
                Err(broadcast::error::RecvError::Lagged(n)) => {
                    warn!(%device_id, "WebSocket event receiver lagged, missed {} events", n);
                }
                Err(broadcast::error::RecvError::Closed) => break,
            }
        }
    });

    // Handle incoming messages from client
    loop {
        tokio::select! {
            msg = receiver.next() => {
                match msg {
                    Some(Ok(Message::Text(text))) => {
                        handle_client_message(&state, device_id, &text, &sender).await;
                    }
                    Some(Ok(Message::Close(_))) | None => {
                        info!(%device_id, "WebSocket client disconnected");
                        break;
                    }
                    Some(Ok(Message::Ping(data))) => {
                        let mut s = sender.lock().await;
                        let _ = s.send(Message::Pong(data)).await;
                    }
                    Some(Err(e)) => {
                        warn!(%device_id, error = %e, "WebSocket error");
                        break;
                    }
                    _ => {}
                }
            }
        }
    }

    // Cleanup
    event_task.abort();
    state.session.remove_device(&device_id);
    state.pool.remove_device_files(&device_id);

    info!(%device_id, %device_name, "WebSocket client fully disconnected");
}

/// Handle a message from a WebSocket client.
async fn handle_client_message(
    state: &AppState,
    device_id: DeviceId,
    text: &str,
    sender: &Arc<tokio::sync::Mutex<futures::stream::SplitSink<WebSocket, Message>>>,
) {
    let msg: ClientMessage = match serde_json::from_str(text) {
        Ok(m) => m,
        Err(e) => {
            warn!(%device_id, error = %e, "Invalid client message");
            let error_msg = ServerMessage::Error {
                message: format!("Invalid message format: {}", e),
            };
            if let Ok(json) = serde_json::to_string(&error_msg) {
                let mut s = sender.lock().await;
                let _ = s.send(Message::Text(json.into())).await;
            }
            return;
        }
    };

    match msg {
        ClientMessage::ShareFile {
            file_name,
            file_size,
        } => {
            info!(%device_id, %file_name, %file_size, "File shared to pool");
            let metadata = FileMetadata::new(file_name, file_size, device_id);
            state.pool.add_file(metadata);
        }

        ClientMessage::RemoveFile { file_id } => {
            // Only owner can remove their files
            if let Some(entry) = state.pool.get_file(&file_id) {
                if entry.metadata.owner_device_id == device_id {
                    state.pool.remove_file(&file_id);
                } else {
                    warn!(%device_id, %file_id, "Unauthorized file removal attempt");
                    let error_msg = ServerMessage::Error {
                        message: "You are not allowed to remove this file.".to_string(),
                    };
                    if let Ok(json) = serde_json::to_string(&error_msg) {
                        let mut s = sender.lock().await;
                        let _ = s.send(Message::Text(json.into())).await;
                    }
                }
            } else {
                let error_msg = ServerMessage::Error {
                    message: "File not found in pool.".to_string(),
                };
                if let Ok(json) = serde_json::to_string(&error_msg) {
                    let mut s = sender.lock().await;
                    let _ = s.send(Message::Text(json.into())).await;
                }
            }
        }

        ClientMessage::RequestTransfer { file_id } => {
            info!(%device_id, %file_id, "Transfer requested");
            // Generate transfer ID and chunk manifest, then notify the owner device
            if let Some(entry) = state.pool.get_file(&file_id) {
                let manifest = yafts_core::ChunkManifest::new(
                    &entry.metadata,
                    yafts_core::constants::DEFAULT_CHUNK_SIZE,
                );
                let transfer_info = yafts_core::TransferInfo {
                    transfer_id: manifest.transfer_id,
                    file_id,
                    file_name: entry.metadata.file_name.clone(),
                    file_size: entry.metadata.file_size,
                    bytes_transferred: 0,
                    status: yafts_core::TransferStatus::WaitingForPeer,
                    sender_device_id: entry.metadata.owner_device_id,
                    receiver_device_id: Some(device_id),
                    started_at: chrono::Utc::now(),
                    chunk_index: None,
                    total_chunks: Some(manifest.total_chunks),
                };
                state
                    .active_transfers
                    .insert(manifest.transfer_id, transfer_info.clone());

                // Broadcast transfer status to all clients
                state
                    .event_bus
                    .broadcast(yafts_pool::PoolEvent::TransferProgress(transfer_info));
            }
        }

        ClientMessage::SetDeviceName { name } => {
            info!(%device_id, %name, "Device name updated");
            // Update would need mutable access; simplified here
        }

        ClientMessage::Ping => {
            let pong = ServerMessage::Pong;
            if let Ok(json) = serde_json::to_string(&pong) {
                let mut s = sender.lock().await;
                let _ = s.send(Message::Text(json.into())).await;
            }
        }
    }
}

/// Convert a pool event to a server message for WebSocket broadcast.
fn event_to_server_message(event: PoolEvent) -> ServerMessage {
    match event {
        PoolEvent::FileAdded(entry) => ServerMessage::FileAdded(entry),
        PoolEvent::FileRemoved { file_id } => ServerMessage::FileRemoved { file_id },
        PoolEvent::PoolSnapshot { files } => ServerMessage::PoolUpdated { files },
        PoolEvent::DeviceJoined(device) => ServerMessage::DeviceJoined(device),
        PoolEvent::DeviceLeft { device_id } => ServerMessage::DeviceLeft { device_id },
        PoolEvent::DeviceSnapshot { devices } => ServerMessage::DevicesUpdated { devices },
        PoolEvent::TransferProgress(info) => ServerMessage::TransferProgress(info),
        PoolEvent::TransferCompleted {
            transfer_id,
            file_id: _,
        } => ServerMessage::TransferCompleted { transfer_id },
        PoolEvent::TransferFailed {
            transfer_id,
            error,
        } => ServerMessage::TransferFailed {
            transfer_id,
            error,
        },
    }
}
