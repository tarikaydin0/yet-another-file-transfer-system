use std::sync::Arc;

use dashmap::DashMap;
use uuid::Uuid;

use yafts_core::{DeviceInfo, TransferId, TransferInfo};
use yafts_pipe::PipeRegistry;
use yafts_pool::{PoolEventBus, SessionManager, SharedPool};
use yafts_security::TokenManager;

/// Central application state shared across all handlers.
#[derive(Clone)]
pub struct AppState {
    /// The shared file pool (metadata only).
    pub pool: SharedPool,
    /// Session manager (devices, authentication).
    pub session: SessionManager,
    /// Pipe registry for HTTP streaming transfers.
    pub pipe_registry: PipeRegistry,
    /// Token manager for session auth.
    pub token_manager: TokenManager,
    /// Event bus for real-time notifications.
    pub event_bus: PoolEventBus,
    /// Active transfers for progress tracking.
    pub active_transfers: Arc<DashMap<TransferId, TransferInfo>>,
    /// Host IP address.
    pub host_ip: String,
    /// Server port.
    pub port: u16,
    /// TLS certificate fingerprint (if TLS enabled).
    pub cert_fingerprint: Option<String>,
}

impl AppState {
    /// Create a new AppState with the given configuration.
    pub fn new(
        device_name: String,
        host_ip: String,
        port: u16,
        cert_fingerprint: Option<String>,
    ) -> Self {
        let event_bus = PoolEventBus::new(256);
        let token_manager = TokenManager::new();

        let host_device = DeviceInfo::new(device_name, host_ip.clone(), port);
        let session_id = Uuid::new_v4();

        let session = SessionManager::new(
            session_id,
            token_manager.token().to_string(),
            host_device,
            event_bus.clone(),
        );

        let pool = SharedPool::new(event_bus.clone());
        let pipe_registry = PipeRegistry::new();

        Self {
            pool,
            session,
            pipe_registry,
            token_manager,
            event_bus,
            active_transfers: Arc::new(DashMap::new()),
            host_ip,
            port,
            cert_fingerprint,
        }
    }
}
