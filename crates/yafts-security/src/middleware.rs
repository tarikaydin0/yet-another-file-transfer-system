use axum::{
    extract::Request,
    http::StatusCode,
    middleware::Next,
    response::{IntoResponse, Response},
};
use tracing::warn;

use crate::tokens::TokenManager;

/// Axum middleware that validates the session token from headers or query params.
pub async fn auth_middleware(
    request: Request,
    next: Next,
) -> Response {
    // Extract token manager from request extensions
    let token_manager = request
        .extensions()
        .get::<TokenManager>()
        .cloned();

    let token_manager = match token_manager {
        Some(tm) => tm,
        None => {
            // No token manager means auth is disabled
            return next.run(request).await;
        }
    };

    // Try to extract token from Authorization header
    let token = request
        .headers()
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.strip_prefix("Bearer "))
        .map(|s| s.to_string());

    // Fall back to query parameter
    let token = token.or_else(|| {
        request
            .uri()
            .query()
            .and_then(|q| {
                url::form_urlencoded::parse(q.as_bytes())
                    .find(|(k, _)| k == "token")
                    .map(|(_, v)| v.to_string())
            })
    });

    match token {
        Some(t) if token_manager.validate(&t) => next.run(request).await,
        Some(_) => {
            warn!("Invalid session token provided");
            (StatusCode::UNAUTHORIZED, "Invalid session token").into_response()
        }
        None => {
            warn!("No session token provided");
            (StatusCode::UNAUTHORIZED, "Session token required").into_response()
        }
    }
}
