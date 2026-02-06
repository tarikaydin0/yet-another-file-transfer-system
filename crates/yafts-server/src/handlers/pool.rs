use axum::extract::State;
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use serde::Serialize;

use yafts_core::PoolEntry;

use crate::state::AppState;

#[derive(Serialize)]
pub struct PoolResponse {
    pub files: Vec<PoolEntry>,
    pub total_count: usize,
}

/// GET /api/pool — get all files in the shared pool.
pub async fn get_pool(State(state): State<AppState>) -> impl IntoResponse {
    let files = state.pool.get_all_files();
    let total_count = files.len();

    Json(PoolResponse { files, total_count })
}

/// GET /api/pool/:file_id — get a specific file entry.
pub async fn get_file(
    State(state): State<AppState>,
    axum::extract::Path(file_id): axum::extract::Path<yafts_core::FileId>,
) -> impl IntoResponse {
    match state.pool.get_file(&file_id) {
        Some(entry) => Json(entry).into_response(),
        None => (StatusCode::NOT_FOUND, "File not found in pool").into_response(),
    }
}
