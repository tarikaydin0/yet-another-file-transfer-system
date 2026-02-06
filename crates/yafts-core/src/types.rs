use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Default chunk size for chunked transfers (1 MB)
pub const DEFAULT_CHUNK_SIZE: u64 = 1024 * 1024;

/// Default server port
pub const DEFAULT_PORT: u16 = 7878;

/// mDNS service type for YAFTS discovery
pub const MDNS_SERVICE_TYPE: &str = "_yafts._tcp.local.";

/// mDNS service name
pub const MDNS_SERVICE_NAME: &str = "yafts";

/// WebSocket path
pub const WS_PATH: &str = "/api/ws";

/// API prefix
pub const API_PREFIX: &str = "/api";

/// Pipe endpoint prefix
pub const PIPE_PREFIX: &str = "/api/pipe";

/// Maximum wait time for pipe matching (seconds)
pub const PIPE_MATCH_TIMEOUT_SECS: u64 = 120;

/// Progress broadcast interval (milliseconds)
pub const PROGRESS_INTERVAL_MS: u64 = 250;

/// Session token byte length
pub const TOKEN_BYTE_LENGTH: usize = 32;

/// Maximum file name length
pub const MAX_FILE_NAME_LENGTH: usize = 255;

/// Minimum supported protocol version
pub const PROTOCOL_VERSION: &str = "1.0.0";

// ── File metadata ──────────────────────────────────────────────────────

/// Unique identifier for a file in the shared pool.
pub type FileId = Uuid;

/// Unique identifier for a transfer pipe.
pub type TransferId = Uuid;

/// Unique identifier for a device.
pub type DeviceId = Uuid;

/// Unique identifier for a session.
pub type SessionId = Uuid;

/// Metadata describing a file shared in the pool.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileMetadata {
    pub file_id: FileId,
    pub file_name: String,
    pub file_size: u64,
    pub mime_type: String,
    pub sha256: Option<String>,
    pub owner_device_id: DeviceId,
    pub shared_at: chrono::DateTime<chrono::Utc>,
}

impl FileMetadata {
    pub fn new(file_name: String, file_size: u64, owner_device_id: DeviceId) -> Self {
        let mime_type = mime_guess::from_path(&file_name)
            .first_or_octet_stream()
            .to_string();

        Self {
            file_id: Uuid::new_v4(),
            file_name,
            file_size,
            mime_type,
            sha256: None,
            owner_device_id,
            shared_at: chrono::Utc::now(),
        }
    }
}

// ── Chunk manifest (for resume support) ────────────────────────────────

/// Information about a single chunk of a file.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChunkInfo {
    pub index: u32,
    pub offset: u64,
    pub size: u64,
    pub sha256: Option<String>,
    pub completed: bool,
}

/// Manifest describing how a file is divided into chunks for transfer.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChunkManifest {
    pub transfer_id: TransferId,
    pub file_id: FileId,
    pub file_name: String,
    pub file_size: u64,
    pub chunk_size: u64,
    pub total_chunks: u32,
    pub sha256: Option<String>,
    pub chunks: Vec<ChunkInfo>,
}

impl ChunkManifest {
    /// Create a new chunk manifest for the given file metadata.
    pub fn new(meta: &FileMetadata, chunk_size: u64) -> Self {
        let total_chunks = ((meta.file_size + chunk_size - 1) / chunk_size) as u32;
        let mut chunks = Vec::with_capacity(total_chunks as usize);

        for i in 0..total_chunks {
            let offset = i as u64 * chunk_size;
            let size = std::cmp::min(chunk_size, meta.file_size - offset);
            chunks.push(ChunkInfo {
                index: i,
                offset,
                size,
                sha256: None,
                completed: false,
            });
        }

        Self {
            transfer_id: Uuid::new_v4(),
            file_id: meta.file_id,
            file_name: meta.file_name.clone(),
            file_size: meta.file_size,
            chunk_size,
            total_chunks,
            sha256: meta.sha256.clone(),
            chunks,
        }
    }

    /// Get the list of incomplete chunk indices.
    pub fn incomplete_chunks(&self) -> Vec<u32> {
        self.chunks
            .iter()
            .filter(|c| !c.completed)
            .map(|c| c.index)
            .collect()
    }

    /// Check if all chunks are complete.
    pub fn is_complete(&self) -> bool {
        self.chunks.iter().all(|c| c.completed)
    }

    /// Mark a chunk as completed.
    pub fn complete_chunk(&mut self, index: u32, sha256: Option<String>) {
        if let Some(chunk) = self.chunks.iter_mut().find(|c| c.index == index) {
            chunk.completed = true;
            chunk.sha256 = sha256;
        }
    }

    /// Get progress as a fraction (0.0 - 1.0).
    pub fn progress(&self) -> f64 {
        if self.total_chunks == 0 {
            return 1.0;
        }
        let completed = self.chunks.iter().filter(|c| c.completed).count() as f64;
        completed / self.total_chunks as f64
    }
}

// ── Pool entry ─────────────────────────────────────────────────────────

/// An entry in the shared file pool.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PoolEntry {
    pub metadata: FileMetadata,
    pub chunk_manifest: Option<ChunkManifest>,
    pub download_count: u32,
    pub is_available: bool,
}

impl PoolEntry {
    pub fn new(metadata: FileMetadata) -> Self {
        Self {
            metadata,
            chunk_manifest: None,
            download_count: 0,
            is_available: true,
        }
    }
}

// ── Device info ────────────────────────────────────────────────────────

/// Information about a device on the network.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeviceInfo {
    pub device_id: DeviceId,
    pub device_name: String,
    pub ip_address: String,
    pub port: u16,
    pub joined_at: chrono::DateTime<chrono::Utc>,
}

impl DeviceInfo {
    pub fn new(device_name: String, ip_address: String, port: u16) -> Self {
        Self {
            device_id: Uuid::new_v4(),
            device_name,
            ip_address,
            port,
            joined_at: chrono::Utc::now(),
        }
    }
}

// ── Transfer status ────────────────────────────────────────────────────

/// Status of a file transfer.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TransferStatus {
    /// Waiting for the other party to connect.
    WaitingForPeer,
    /// Transfer is in progress.
    InProgress,
    /// Transfer completed successfully.
    Completed,
    /// Transfer failed with an error message.
    Failed(String),
    /// Transfer was cancelled.
    Cancelled,
}

/// Information about an active transfer.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransferInfo {
    pub transfer_id: TransferId,
    pub file_id: FileId,
    pub file_name: String,
    pub file_size: u64,
    pub bytes_transferred: u64,
    pub status: TransferStatus,
    pub sender_device_id: DeviceId,
    pub receiver_device_id: Option<DeviceId>,
    pub started_at: chrono::DateTime<chrono::Utc>,
    pub chunk_index: Option<u32>,
    pub total_chunks: Option<u32>,
}

// ── WebSocket messages ─────────────────────────────────────────────────

/// Messages sent from the server to clients over WebSocket.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload")]
pub enum ServerMessage {
    /// Pool state has been updated.
    PoolUpdated { files: Vec<PoolEntry> },
    /// A file was added to the pool.
    FileAdded(PoolEntry),
    /// A file was removed from the pool.
    FileRemoved { file_id: FileId },
    /// Device list updated.
    DevicesUpdated { devices: Vec<DeviceInfo> },
    /// A device joined the session.
    DeviceJoined(DeviceInfo),
    /// A device left the session.
    DeviceLeft { device_id: DeviceId },
    /// Transfer progress update.
    TransferProgress(TransferInfo),
    /// Transfer completed.
    TransferCompleted { transfer_id: TransferId },
    /// Transfer failed.
    TransferFailed {
        transfer_id: TransferId,
        error: String,
    },
    /// Session info on initial connection.
    SessionInfo {
        session_id: SessionId,
        device_id: DeviceId,
        device_name: String,
    },
    /// Error message.
    Error { message: String },
    /// Pong reply.
    Pong,
}

/// Messages sent from clients to the server over WebSocket.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload")]
pub enum ClientMessage {
    /// Share a file to the pool (metadata only).
    ShareFile {
        file_name: String,
        file_size: u64,
    },
    /// Remove a file from the pool.
    RemoveFile { file_id: FileId },
    /// Request to download a file from the pool.
    RequestTransfer { file_id: FileId },
    /// Set device name.
    SetDeviceName { name: String },
    /// Ping to keep connection alive.
    Ping,
}

// ── QR pairing payload ────────────────────────────────────────────────

/// Payload encoded in the QR code for device pairing.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PairingPayload {
    pub host_ip: String,
    pub port: u16,
    pub session_token: String,
    pub session_id: SessionId,
    pub cert_fingerprint: Option<String>,
    pub protocol_version: String,
}

impl PairingPayload {
    pub fn new(
        host_ip: String,
        port: u16,
        session_token: String,
        session_id: SessionId,
        cert_fingerprint: Option<String>,
    ) -> Self {
        Self {
            host_ip,
            port,
            session_token,
            session_id,
            cert_fingerprint,
            protocol_version: PROTOCOL_VERSION.to_string(),
        }
    }
}
