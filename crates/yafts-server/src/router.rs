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

    let pipe_state = PipeState::new(state.pipe_registry.clone());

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
