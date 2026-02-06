use axum::extract::State;
use axum::http::header;
use axum::response::IntoResponse;
use axum::Json;
use serde::Serialize;

use yafts_qr::{generate_qr_svg, PairingPayloadBuilder};

use crate::state::AppState;

#[derive(Serialize)]
pub struct QrResponse {
    pub svg: String,
    pub payload_json: String,
    pub short_code: String,
    pub session_id: String,
    pub host_url: String,
}

/// GET /api/qr — get the QR code for device pairing.
pub async fn get_qr(State(state): State<AppState>) -> impl IntoResponse {
    let builder = PairingPayloadBuilder::new(
        state.host_ip.clone(),
        state.port,
        state.token_manager.token().to_string(),
        state.session.session_id(),
    );

    let builder = if let Some(ref fp) = state.cert_fingerprint {
        PairingPayloadBuilder::new(
            state.host_ip.clone(),
            state.port,
            state.token_manager.token().to_string(),
            state.session.session_id(),
        )
        .cert_fingerprint(fp.clone())
    } else {
        builder
    };

    let payload_json = builder.build_json();

    let svg = match generate_qr_svg(&payload_json) {
        Ok(s) => s,
        Err(e) => {
            return (
                axum::http::StatusCode::INTERNAL_SERVER_ERROR,
                format!("Failed to generate QR code: {}", e),
            )
                .into_response()
        }
    };

    let short_code = yafts_security::TokenManager::generate_short_code();

    let protocol = if state.cert_fingerprint.is_some() {
        "https"
    } else {
        "http"
    };
    let host_url = format!("{}://{}:{}", protocol, state.host_ip, state.port);

    Json(QrResponse {
        svg,
        payload_json,
        short_code,
        session_id: state.session.session_id().to_string(),
        host_url,
    })
    .into_response()
}

/// GET /api/qr/svg — get the QR code as a raw SVG image.
pub async fn get_qr_svg(State(state): State<AppState>) -> impl IntoResponse {
    let builder = PairingPayloadBuilder::new(
        state.host_ip.clone(),
        state.port,
        state.token_manager.token().to_string(),
        state.session.session_id(),
    );

    let payload_json = builder.build_json();

    match generate_qr_svg(&payload_json) {
        Ok(svg) => ([(header::CONTENT_TYPE, "image/svg+xml")], svg).into_response(),
        Err(e) => (
            axum::http::StatusCode::INTERNAL_SERVER_ERROR,
            format!("Failed to generate QR: {}", e),
        )
            .into_response(),
    }
}
