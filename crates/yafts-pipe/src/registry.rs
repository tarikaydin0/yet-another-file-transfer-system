use std::sync::Arc;

use dashmap::DashMap;
use tokio::sync::Mutex;

use yafts_core::TransferId;

use crate::pipe::Pipe;

/// Global registry of active pipes.
/// Thread-safe, lock-free reads via DashMap.
#[derive(Clone)]
pub struct PipeRegistry {
    pipes: Arc<DashMap<TransferId, Arc<Mutex<Pipe>>>>,
}

impl PipeRegistry {
    /// Create a new empty registry.
    pub fn new() -> Self {
        Self {
            pipes: Arc::new(DashMap::new()),
        }
    }

    /// Get or create a pipe for the given transfer ID.
    pub fn get_or_create(&self, transfer_id: TransferId) -> Arc<Mutex<Pipe>> {
        self.pipes
            .entry(transfer_id)
            .or_insert_with(|| Arc::new(Mutex::new(Pipe::new(transfer_id))))
            .clone()
    }

    /// Get an existing pipe.
    pub fn get(&self, transfer_id: &TransferId) -> Option<Arc<Mutex<Pipe>>> {
        self.pipes.get(transfer_id).map(|r| r.clone())
    }

    /// Remove a pipe from the registry.
    pub fn remove(&self, transfer_id: &TransferId) -> Option<Arc<Mutex<Pipe>>> {
        self.pipes.remove(transfer_id).map(|(_, v)| v)
    }

    /// Get the number of active pipes.
    pub fn len(&self) -> usize {
        self.pipes.len()
    }

    /// Check if the registry is empty.
    pub fn is_empty(&self) -> bool {
        self.pipes.is_empty()
    }

    /// Remove stale pipes older than the given duration.
    pub fn cleanup_stale(&self, max_age: std::time::Duration) {
        let now = std::time::Instant::now();
        self.pipes.retain(|_, pipe| {
            // Try to lock; if we can, check age. If we can't, keep it.
            if let Ok(p) = pipe.try_lock() {
                now.duration_since(p.created_at) < max_age
            } else {
                true // Pipe is actively being used
            }
        });
    }
}

impl Default for PipeRegistry {
    fn default() -> Self {
        Self::new()
    }
}
