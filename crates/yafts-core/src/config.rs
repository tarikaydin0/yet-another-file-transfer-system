use serde::{Deserialize, Serialize};

use crate::constants::{DEFAULT_CHUNK_SIZE, DEFAULT_PORT};

/// Application-level configuration.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    /// Port to listen on.
    pub port: u16,
    /// Device display name.
    pub device_name: String,
    /// Chunk size for chunked transfers (bytes).
    pub chunk_size: u64,
    /// Whether to enable TLS.
    pub tls_enabled: bool,
    /// Whether to enable mDNS discovery.
    pub mdns_enabled: bool,
    /// Directory for storing TLS certificates and runtime data.
    pub data_dir: String,
    /// Maximum concurrent transfers.
    pub max_concurrent_transfers: usize,
    /// Enable compression for transfers.
    pub compression_enabled: bool,
    /// Open browser on start.
    pub open_browser: bool,
}

impl Default for AppConfig {
    fn default() -> Self {
        let hostname = hostname::get()
            .ok()
            .and_then(|h| h.into_string().ok())
            .unwrap_or_else(|| "YAFTS Device".to_string());

        Self {
            port: DEFAULT_PORT,
            device_name: hostname,
            chunk_size: DEFAULT_CHUNK_SIZE,
            tls_enabled: false,
            mdns_enabled: true,
            data_dir: "yafts-data".to_string(),
            max_concurrent_transfers: 10,
            compression_enabled: false,
            open_browser: true,
        }
    }
}
