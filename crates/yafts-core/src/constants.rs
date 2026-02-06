/// Default chunk size for chunked transfers (1 MB).
pub const DEFAULT_CHUNK_SIZE: u64 = 1024 * 1024;

/// Default server port.
pub const DEFAULT_PORT: u16 = 7878;

/// mDNS service type for YAFTS discovery.
pub const MDNS_SERVICE_TYPE: &str = "_yafts._tcp.local.";

/// mDNS service name prefix.
pub const MDNS_SERVICE_NAME: &str = "yafts";

/// WebSocket endpoint path.
pub const WS_PATH: &str = "/api/ws";

/// API prefix.
pub const API_PREFIX: &str = "/api";

/// Pipe endpoint prefix.
pub const PIPE_PREFIX: &str = "/api/pipe";

/// Maximum wait time for sender/receiver pipe matching (seconds).
pub const PIPE_MATCH_TIMEOUT_SECS: u64 = 120;

/// Interval for progress broadcasts to WebSocket clients (milliseconds).
pub const PROGRESS_INTERVAL_MS: u64 = 250;

/// Byte length of cryptographic session tokens.
pub const TOKEN_BYTE_LENGTH: usize = 32;

/// Maximum file name length.
pub const MAX_FILE_NAME_LENGTH: usize = 255;

/// Protocol version.
pub const PROTOCOL_VERSION: &str = "1.0.0";
