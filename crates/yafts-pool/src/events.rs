use serde::{Deserialize, Serialize};
use tokio::sync::broadcast;

use yafts_core::{DeviceId, DeviceInfo, FileId, PoolEntry, TransferInfo};

/// Events that occur in the shared pool / session.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "event_type", content = "data")]
pub enum PoolEvent {
    /// A file was added to the shared pool.
    FileAdded(PoolEntry),
    /// A file was removed from the shared pool.
    FileRemoved { file_id: FileId },
    /// The full pool state (sent on initial connect).
    PoolSnapshot { files: Vec<PoolEntry> },
    /// A device joined the session.
    DeviceJoined(DeviceInfo),
    /// A device left the session.
    DeviceLeft { device_id: DeviceId },
    /// The full device list (sent on initial connect).
    DeviceSnapshot { devices: Vec<DeviceInfo> },
    /// Transfer progress update.
    TransferProgress(TransferInfo),
    /// Transfer completed.
    TransferCompleted {
        transfer_id: yafts_core::TransferId,
        file_id: FileId,
    },
    /// Transfer failed.
    TransferFailed {
        transfer_id: yafts_core::TransferId,
        error: String,
    },
}

/// Event bus for broadcasting pool events to all connected WebSocket clients.
#[derive(Clone)]
pub struct PoolEventBus {
    sender: broadcast::Sender<PoolEvent>,
}

impl PoolEventBus {
    /// Create a new event bus with the given channel capacity.
    pub fn new(capacity: usize) -> Self {
        let (sender, _) = broadcast::channel(capacity);
        Self { sender }
    }

    /// Broadcast an event to all subscribers.
    pub fn broadcast(&self, event: PoolEvent) {
        // Ignore errors: they occur when there are no subscribers
        let _ = self.sender.send(event);
    }

    /// Subscribe to events.
    pub fn subscribe(&self) -> broadcast::Receiver<PoolEvent> {
        self.sender.subscribe()
    }

    /// Get the number of active subscribers.
    pub fn subscriber_count(&self) -> usize {
        self.sender.receiver_count()
    }
}

impl Default for PoolEventBus {
    fn default() -> Self {
        Self::new(256)
    }
}
