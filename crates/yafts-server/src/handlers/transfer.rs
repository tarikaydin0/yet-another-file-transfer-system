use axum::extract::State;
use axum::response::IntoResponse;
use axum::Json;
use serde::Serialize;

use yafts_core::TransferInfo;

use crate::state::AppState;

#[derive(Serialize)]
pub struct TransfersResponse {
    pub active_transfers: Vec<TransferInfo>,
    pub total_count: usize,
}

/// GET /api/transfers — get all active transfers.
pub async fn get_transfers(State(state): State<AppState>) -> impl IntoResponse {
    let transfers: Vec<TransferInfo> = state
        .active_transfers
        .iter()
        .map(|r| r.value().clone())
        .collect();
    let total_count = transfers.len();

    Json(TransfersResponse {
        active_transfers: transfers,
        total_count,
    })
}
