use axum::http::header;
use axum::response::{Html, IntoResponse, Response};
use rust_embed::Embed;

/// Embedded static files from the React build output.
#[derive(Embed)]
#[folder = "../../web/dist"]
#[prefix = ""]
struct WebAssets;

/// Serve embedded static files or fall back to index.html for SPA routing.
pub async fn static_handler(
    axum::extract::Path(path): axum::extract::Path<String>,
) -> impl IntoResponse {
    serve_file(&path)
}

/// Serve the index.html for the root path.
pub async fn index_handler() -> impl IntoResponse {
    serve_file("index.html")
}

/// Serve a specific file from embedded assets.
fn serve_file(path: &str) -> Response {
    // Try the exact path first
    if let Some(file) = WebAssets::get(path) {
        let mime = mime_guess::from_path(path).first_or_octet_stream();
        (
            [(header::CONTENT_TYPE, mime.as_ref())],
            file.data.to_vec(),
        )
            .into_response()
    } else {
        // SPA fallback: serve index.html
        match WebAssets::get("index.html") {
            Some(file) => Html(String::from_utf8_lossy(&file.data).to_string()).into_response(),
            None => (
                axum::http::StatusCode::NOT_FOUND,
                "Web UI not found. Build the frontend first: cd web && npm run build",
            )
                .into_response(),
        }
    }
}
