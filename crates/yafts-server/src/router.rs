use axum::routing::{get, post};
use axum::Router;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;

use yafts_pipe::handlers::PipeState;

use crate::handlers;
use crate::state::AppState;
use crate::ws;

/// Build the complete Axum router.
pub fn build_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    // Create pipe state with a completion callback that broadcasts to WebSocket clients
    let event_bus = state.event_bus.clone();
    let active_transfers = state.active_transfers.clone();
    let pool = state.pool.clone();

    let pipe_state = PipeState::new(state.pipe_registry.clone())
        .with_completion_callback(move |transfer_id| {
            // Update transfer status and capture a snapshot for broadcast.
            let mut file_id = yafts_core::FileId::default();
            let mut transfer_snapshot = None;

            if let Some(mut transfer) = active_transfers.get_mut(&transfer_id) {
                transfer.status = yafts_core::TransferStatus::Completed;
                transfer.bytes_transferred = transfer.file_size;
                file_id = transfer.file_id;
                transfer_snapshot = Some(transfer.clone());
            }

            if let Some(info) = transfer_snapshot {
                event_bus.broadcast(yafts_pool::PoolEvent::TransferProgress(info));
            }

            // Broadcast completion to all WebSocket clients
            event_bus.broadcast(yafts_pool::PoolEvent::TransferCompleted {
                transfer_id,
                file_id,
            });

            // Increment download count in the pool
            if file_id != yafts_core::FileId::default() {
                pool.increment_download_count(&file_id);
            }
        });

    // API routes
    let api_routes = Router::new()
        // Pool endpoints
        .route("/pool", get(handlers::pool::get_pool))
        .route("/pool/{file_id}", get(handlers::pool::get_file))
        // Device endpoints
        .route("/devices", get(handlers::devices::get_devices))
        // Transfer endpoints
        .route("/transfers", get(handlers::transfer::get_transfers))
        // QR code endpoints
        .route("/qr", get(handlers::qr::get_qr))
        .route("/qr/svg", get(handlers::qr::get_qr_svg))
        // WebSocket
        .route("/ws", get(ws::ws_handler))
        .with_state(state.clone());

    // Pipe routes (HTTP streaming relay)
    let pipe_routes = Router::new()
        .route(
            "/pipe/{transfer_id}",
            post(yafts_pipe::handlers::handle_upload)
                .get(yafts_pipe::handlers::handle_download),
        )
        .route(
            "/pipe/{transfer_id}/chunk/{chunk_index}",
            post(yafts_pipe::handlers::handle_chunk_upload)
                .get(yafts_pipe::handlers::handle_chunk_download),
        )
        .with_state(pipe_state);

    // Static file serving (embedded React app)
    let static_routes = Router::new()
        .route("/", get(crate::embedded::index_handler))
        .route("/{*path}", get(crate::embedded::static_handler));

    // Combine all routes
    Router::new()
        .nest("/api", api_routes)
        .nest("/api", pipe_routes)
        .merge(static_routes)
        .layer(cors)
        .layer(TraceLayer::new_for_http())
}
