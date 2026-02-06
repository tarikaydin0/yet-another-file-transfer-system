use std::sync::atomic::AtomicU64;
use std::sync::Arc;
use std::time::Duration;

use axum::body::Body;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use tokio::sync::{mpsc, oneshot};
use tracing::{error, info, warn};
use uuid::Uuid;

use yafts_core::constants::PIPE_MATCH_TIMEOUT_SECS;
use yafts_core::TransferId;

use crate::pipe::{PipeReceiver, PipeResponse, PipeSender, PipeSenderMeta};
use crate::registry::PipeRegistry;

/// Callback type for broadcasting transfer completion.
type CompletionCallback = Arc<dyn Fn(TransferId) + Send + Sync>;

/// Shared state for pipe handlers.
#[derive(Clone)]
pub struct PipeState {
    pub registry: PipeRegistry,
    /// Optional callback invoked when a pipe transfer completes.
    pub on_transfer_complete: Option<CompletionCallback>,
}

impl PipeState {
    pub fn new(registry: PipeRegistry) -> Self {
        Self {
            registry,
            on_transfer_complete: None,
        }
    }

    /// Set a callback that will be invoked when a pipe transfer completes.
    pub fn with_completion_callback<F>(mut self, cb: F) -> Self
    where
        F: Fn(TransferId) + Send + Sync + 'static,
    {
        self.on_transfer_complete = Some(Arc::new(cb));
        self
    }

    /// Notify that a transfer has completed.
    fn notify_completion(&self, transfer_id: TransferId) {
        if let Some(ref cb) = self.on_transfer_complete {
            cb(transfer_id);
        }
    }
}

// ── Sender handler (POST /api/pipe/:transfer_id) ──────────────────────

/// Handle a sender uploading data to a pipe.
/// The body is NOT buffered — it streams through directly to the receiver.
pub async fn handle_upload(
    State(state): State<PipeState>,
    Path(transfer_id): Path<TransferId>,
    headers: HeaderMap,
    body: Body,
) -> Response {
    info!(%transfer_id, "Sender connected to pipe");

    // Extract metadata from headers
    let file_name = headers
        .get("x-yafts-filename")
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string());

    let file_size = headers
        .get("content-length")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.parse::<u64>().ok());

    let content_type = headers
        .get("content-type")
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string());

    let chunk_index = headers
        .get("x-yafts-chunk-index")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.parse::<u32>().ok());

    let bytes_sent = Arc::new(AtomicU64::new(0));
    let (status_tx, mut status_rx) = mpsc::channel::<String>(16);

    let sender = PipeSender {
        meta: PipeSenderMeta {
            transfer_id,
            file_name,
            file_size,
            content_type,
            chunk_index,
        },
        body,
        status_tx,
        bytes_sent: bytes_sent.clone(),
    };

    // Get or create the pipe and try to match
    let pipe_lock = state.registry.get_or_create(transfer_id);

    {
        let mut pipe = pipe_lock.lock().await;

        if pipe.sender.is_some() {
            warn!(%transfer_id, "Sender already connected to this pipe");
            return (StatusCode::CONFLICT, "Sender already connected").into_response();
        }

        pipe.sender = Some(sender);

        // If receiver is already waiting, execute transfer immediately
        if pipe.is_ready() {
            info!(%transfer_id, "Both parties ready — executing transfer");
            pipe.transfer();
            drop(pipe);
            // Wait for status messages
            return wait_for_sender_completion(&mut status_rx, transfer_id, &state).await;
        }
    }

    // Receiver hasn't arrived yet — wait
    info!(%transfer_id, "Sender waiting for receiver...");

    let timeout = Duration::from_secs(PIPE_MATCH_TIMEOUT_SECS);

    tokio::select! {
        // Wait for the receiver to arrive (transfer will happen in the receiver handler)
        msg = status_rx.recv() => {
            match msg {
                Some(status) => {
                    info!(%transfer_id, %status, "Transfer status received");
                    wait_for_sender_completion(&mut status_rx, transfer_id, &state).await
                }
                None => {
                    warn!(%transfer_id, "Status channel closed unexpectedly");
                    state.registry.remove(&transfer_id);
                    (StatusCode::INTERNAL_SERVER_ERROR, "Transfer interrupted").into_response()
                }
            }
        }
        _ = tokio::time::sleep(timeout) => {
            warn!(%transfer_id, "Pipe timeout — no receiver connected");
            state.registry.remove(&transfer_id);
            (StatusCode::REQUEST_TIMEOUT, "No receiver connected within timeout").into_response()
        }
    }
}

/// Wait for the sender's body to finish streaming and collect status messages.
async fn wait_for_sender_completion(
    status_rx: &mut mpsc::Receiver<String>,
    transfer_id: TransferId,
    state: &PipeState,
) -> Response {
    // Collect remaining status messages until the channel closes
    // (channel closes when the body is fully consumed or an error occurs)
    let mut last_status = "Transfer started".to_string();
    while let Ok(msg) = tokio::time::timeout(Duration::from_secs(300), status_rx.recv()).await {
        match msg {
            Some(status) => last_status = status,
            None => break, // Channel closed — transfer complete
        }
    }

    info!(%transfer_id, %last_status, "Sender transfer completed");

    // Notify that the transfer is complete so all WebSocket clients get updated
    state.notify_completion(transfer_id);

    (StatusCode::OK, last_status).into_response()
}

// ── Receiver handler (GET /api/pipe/:transfer_id) ─────────────────────

/// Handle a receiver requesting data from a pipe.
/// If the sender is already connected, stream data immediately.
/// Otherwise, wait for the sender to connect.
pub async fn handle_download(
    State(state): State<PipeState>,
    Path(transfer_id): Path<TransferId>,
) -> Response {
    info!(%transfer_id, "Receiver connected to pipe");

    let (response_tx, response_rx) = oneshot::channel::<PipeResponse>();

    let receiver = PipeReceiver { response_tx };

    // Get or create the pipe and try to match
    let pipe_lock = state.registry.get_or_create(transfer_id);

    {
        let mut pipe = pipe_lock.lock().await;

        if pipe.receiver.is_some() {
            warn!(%transfer_id, "Receiver already connected to this pipe");
            return (StatusCode::CONFLICT, "Receiver already connected").into_response();
        }

        pipe.receiver = Some(receiver);

        // If sender is already waiting, execute transfer immediately
        if pipe.is_ready() {
            info!(%transfer_id, "Both parties ready — executing transfer");
            pipe.transfer();
        }
    }

    // Wait for the response (either matched immediately or when sender arrives)
    let timeout = Duration::from_secs(PIPE_MATCH_TIMEOUT_SECS);

    match tokio::time::timeout(timeout, response_rx).await {
        Ok(Ok(pipe_response)) => {
            info!(%transfer_id, "Receiver starting download");
            build_download_response(pipe_response, transfer_id)
        }
        Ok(Err(_)) => {
            warn!(%transfer_id, "Response channel dropped — sender disconnected");
            state.registry.remove(&transfer_id);
            (StatusCode::GONE, "Sender disconnected").into_response()
        }
        Err(_) => {
            warn!(%transfer_id, "Pipe timeout — no sender connected");
            state.registry.remove(&transfer_id);
            (StatusCode::REQUEST_TIMEOUT, "No sender connected within timeout").into_response()
        }
    }
}

/// Build the HTTP download response from the piped body.
fn build_download_response(pipe_response: PipeResponse, transfer_id: TransferId) -> Response {
    let mut builder = Response::builder().status(StatusCode::OK);

    // Forward content type
    if let Some(ref ct) = pipe_response.content_type {
        builder = builder.header("content-type", ct.as_str());
    } else {
        builder = builder.header("content-type", "application/octet-stream");
    }

    // Forward content length
    if let Some(len) = pipe_response.content_length {
        builder = builder.header("content-length", len.to_string());
    }

    // Set filename for download
    if let Some(ref name) = pipe_response.file_name {
        builder = builder.header(
            "content-disposition",
            format!("attachment; filename=\"{}\"", name),
        );
    }

    // YAFTS-specific headers
    builder = builder.header("x-yafts-transfer-id", transfer_id.to_string());

    // Cleanup pipe after response is built
    builder.body(pipe_response.body).unwrap_or_else(|e| {
        error!(%transfer_id, error = %e, "Failed to build download response");
        (StatusCode::INTERNAL_SERVER_ERROR, "Response build failed").into_response()
    })
}

// ── Chunk-specific handlers ───────────────────────────────────────────

/// Handle a sender uploading a specific chunk (POST /api/pipe/:transfer_id/chunk/:chunk_index)
pub async fn handle_chunk_upload(
    State(state): State<PipeState>,
    Path((transfer_id, chunk_index)): Path<(TransferId, u32)>,
    headers: HeaderMap,
    body: Body,
) -> Response {
    // Create a sub-transfer ID for this specific chunk
    let chunk_transfer_id = Uuid::new_v5(
        &transfer_id,
        format!("chunk-{}", chunk_index).as_bytes(),
    );

    info!(%transfer_id, %chunk_index, %chunk_transfer_id, "Chunk sender connected");

    let mut modified_headers = headers.clone();
    modified_headers.insert(
        "x-yafts-chunk-index",
        chunk_index.to_string().parse().unwrap(),
    );

    // Reuse the standard upload handler with the chunk transfer ID
    handle_upload(
        State(state),
        Path(chunk_transfer_id),
        modified_headers,
        body,
    )
    .await
}

/// Handle a receiver requesting a specific chunk (GET /api/pipe/:transfer_id/chunk/:chunk_index)
pub async fn handle_chunk_download(
    State(state): State<PipeState>,
    Path((transfer_id, chunk_index)): Path<(TransferId, u32)>,
) -> Response {
    let chunk_transfer_id = Uuid::new_v5(
        &transfer_id,
        format!("chunk-{}", chunk_index).as_bytes(),
    );

    info!(%transfer_id, %chunk_index, %chunk_transfer_id, "Chunk receiver connected");

    handle_download(State(state), Path(chunk_transfer_id)).await
}
