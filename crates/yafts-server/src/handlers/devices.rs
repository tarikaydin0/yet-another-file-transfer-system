use axum::extract::State;
use axum::response::IntoResponse;
use axum::Json;
use serde::Serialize;

use yafts_core::DeviceInfo;

use crate::state::AppState;

#[derive(Serialize)]
pub struct DevicesResponse {
    pub devices: Vec<DeviceInfo>,
    pub total_count: usize,
}

/// GET /api/devices — get all connected devices.
pub async fn get_devices(State(state): State<AppState>) -> impl IntoResponse {
    let devices = state.session.get_client_devices();
    let total_count = devices.len();

    Json(DevicesResponse {
        devices,
        total_count,
    })
}
