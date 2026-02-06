use thiserror::Error;

/// Central error type for the YAFTS system.
#[derive(Debug, Error)]
pub enum YaftsError {
    // ── I/O ──
    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),

    // ── Serialization ──
    #[error("Serialization error: {0}")]
    Serialization(#[from] serde_json::Error),

    // ── Transfer ──
    #[error("Transfer not found: {0}")]
    TransferNotFound(String),

    #[error("Transfer timeout: peer did not connect within the allowed time")]
    TransferTimeout,

    #[error("Transfer cancelled")]
    TransferCancelled,

    #[error("Transfer already in progress: {0}")]
    TransferAlreadyInProgress(String),

    #[error("Chunk hash mismatch at index {index}: expected {expected}, got {actual}")]
    ChunkHashMismatch {
        index: u32,
        expected: String,
        actual: String,
    },

    // ── Pool ──
    #[error("File not found in pool: {0}")]
    FileNotFound(String),

    #[error("File already exists in pool: {0}")]
    FileAlreadyExists(String),

    // ── Security ──
    #[error("Authentication failed: {0}")]
    AuthenticationFailed(String),

    #[error("Invalid session token")]
    InvalidToken,

    #[error("TLS error: {0}")]
    TlsError(String),

    #[error("Certificate generation failed: {0}")]
    CertificateError(String),

    // ── Discovery ──
    #[error("mDNS error: {0}")]
    MdnsError(String),

    #[error("No network interface found")]
    NoNetworkInterface,

    // ── WebSocket ──
    #[error("WebSocket error: {0}")]
    WebSocketError(String),

    // ── Config ──
    #[error("Configuration error: {0}")]
    ConfigError(String),

    // ── Generic ──
    #[error("{0}")]
    Custom(String),
}

/// Convenience Result type for YAFTS operations.
pub type YaftsResult<T> = Result<T, YaftsError>;

impl YaftsError {
    /// Convert to an HTTP status code.
    pub fn status_code(&self) -> u16 {
        match self {
            Self::AuthenticationFailed(_) | Self::InvalidToken => 401,
            Self::FileNotFound(_) | Self::TransferNotFound(_) => 404,
            Self::FileAlreadyExists(_) | Self::TransferAlreadyInProgress(_) => 409,
            Self::TransferTimeout => 408,
            Self::TransferCancelled => 499,
            _ => 500,
        }
    }
}
