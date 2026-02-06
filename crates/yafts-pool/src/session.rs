use std::sync::Arc;

use dashmap::DashMap;
use tracing::{info, warn};

use yafts_core::{DeviceId, DeviceInfo, SessionId};

use crate::events::{PoolEvent, PoolEventBus};

/// Manages the current session and connected devices.
#[derive(Clone)]
pub struct SessionManager {
    session_id: SessionId,
    session_token: String,
    host_device_id: DeviceId,
    devices: Arc<DashMap<DeviceId, DeviceInfo>>,
    event_bus: PoolEventBus,
}

impl SessionManager {
    /// Create a new session.
    pub fn new(
        session_id: SessionId,
        session_token: String,
        host_device: DeviceInfo,
        event_bus: PoolEventBus,
    ) -> Self {
        let host_device_id = host_device.device_id;
        let devices = Arc::new(DashMap::new());
        devices.insert(host_device.device_id, host_device);

        Self {
            session_id,
            session_token,
            host_device_id,
            devices,
            event_bus,
        }
    }

    /// Get the session ID.
    pub fn session_id(&self) -> SessionId {
        self.session_id
    }

    /// Get the session token.
    pub fn session_token(&self) -> &str {
        &self.session_token
    }

    /// Get the host device ID.
    pub fn host_device_id(&self) -> DeviceId {
        self.host_device_id
    }

    /// Validate a session token.
    pub fn validate_token(&self, token: &str) -> bool {
        // Constant-time comparison to prevent timing attacks
        use subtle::ConstantTimeEq;
        let a = self.session_token.as_bytes();
        let b = token.as_bytes();
        if a.len() != b.len() {
            return false;
        }
        a.ct_eq(b).into()
    }

    /// Add a device to the session.
    pub fn add_device(&self, device: DeviceInfo) {
        let device_id = device.device_id;
        let device_name = device.device_name.clone();

        info!(%device_id, %device_name, "Device joined session");

        self.devices.insert(device_id, device.clone());
        self.event_bus.broadcast(PoolEvent::DeviceJoined(device));
    }

    /// Remove a device from the session.
    pub fn remove_device(&self, device_id: &DeviceId) -> Option<DeviceInfo> {
        let removed = self.devices.remove(device_id).map(|(_, v)| v);

        if let Some(ref device) = removed {
            info!(device_id = %device.device_id, device_name = %device.device_name, "Device left session");
            self.event_bus
                .broadcast(PoolEvent::DeviceLeft { device_id: *device_id });
        } else {
            warn!(%device_id, "Attempted to remove non-existent device");
        }

        removed
    }

    /// Get a device by ID.
    pub fn get_device(&self, device_id: &DeviceId) -> Option<DeviceInfo> {
        self.devices.get(device_id).map(|r| r.clone())
    }

    /// Get all connected devices.
    pub fn get_all_devices(&self) -> Vec<DeviceInfo> {
        self.devices.iter().map(|r| r.value().clone()).collect()
    }

    /// Get devices visible to clients (excludes the host device).
    pub fn get_client_devices(&self) -> Vec<DeviceInfo> {
        self.devices
            .iter()
            .filter(|r| *r.key() != self.host_device_id)
            .map(|r| r.value().clone())
            .collect()
    }

    /// Get the number of connected devices.
    pub fn device_count(&self) -> usize {
        self.devices.len()
    }

    /// Get a snapshot of all devices for initial sync.
    pub fn device_snapshot(&self) -> Vec<DeviceInfo> {
        self.get_all_devices()
    }

    /// Get the event bus.
    pub fn event_bus(&self) -> &PoolEventBus {
        &self.event_bus
    }
}
