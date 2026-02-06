use std::sync::Arc;

use dashmap::DashMap;
use tracing::{info, warn};

use yafts_core::{DeviceId, FileId, FileMetadata, PoolEntry};

use crate::events::{PoolEvent, PoolEventBus};

/// The shared file pool — holds metadata about files available for transfer.
/// Files are NOT stored here; only their metadata (addresses) are held.
/// The actual file data lives on the owner device and is piped through on demand.
#[derive(Clone)]
pub struct SharedPool {
    files: Arc<DashMap<FileId, PoolEntry>>,
    event_bus: PoolEventBus,
}

impl SharedPool {
    /// Create a new empty shared pool.
    pub fn new(event_bus: PoolEventBus) -> Self {
        Self {
            files: Arc::new(DashMap::new()),
            event_bus,
        }
    }

    /// Add a file to the pool. Broadcasts a `FileAdded` event.
    pub fn add_file(&self, metadata: FileMetadata) -> PoolEntry {
        let entry = PoolEntry::new(metadata);
        let file_id = entry.metadata.file_id;
        let file_name = entry.metadata.file_name.clone();

        info!(%file_id, %file_name, "File added to pool");

        self.files.insert(file_id, entry.clone());
        self.event_bus.broadcast(PoolEvent::FileAdded(entry.clone()));

        entry
    }

    /// Remove a file from the pool. Broadcasts a `FileRemoved` event.
    pub fn remove_file(&self, file_id: &FileId) -> Option<PoolEntry> {
        let removed = self.files.remove(file_id).map(|(_, v)| v);

        if removed.is_some() {
            info!(%file_id, "File removed from pool");
            self.event_bus
                .broadcast(PoolEvent::FileRemoved { file_id: *file_id });
        } else {
            warn!(%file_id, "Attempted to remove non-existent file");
        }

        removed
    }

    /// Remove all files owned by a specific device.
    pub fn remove_device_files(&self, device_id: &DeviceId) {
        let files_to_remove: Vec<FileId> = self
            .files
            .iter()
            .filter(|entry| entry.value().metadata.owner_device_id == *device_id)
            .map(|entry| *entry.key())
            .collect();

        for file_id in files_to_remove {
            self.remove_file(&file_id);
        }
    }

    /// Get a file entry by ID.
    pub fn get_file(&self, file_id: &FileId) -> Option<PoolEntry> {
        self.files.get(file_id).map(|r| r.clone())
    }

    /// Get all files in the pool.
    pub fn get_all_files(&self) -> Vec<PoolEntry> {
        self.files.iter().map(|r| r.value().clone()).collect()
    }

    /// Get all files owned by a specific device.
    pub fn get_device_files(&self, device_id: &DeviceId) -> Vec<PoolEntry> {
        self.files
            .iter()
            .filter(|entry| entry.value().metadata.owner_device_id == *device_id)
            .map(|entry| entry.value().clone())
            .collect()
    }

    /// Increment the download count for a file.
    pub fn increment_download_count(&self, file_id: &FileId) {
        if let Some(mut entry) = self.files.get_mut(file_id) {
            entry.download_count += 1;
        }
    }

    /// Get the total number of files in the pool.
    pub fn file_count(&self) -> usize {
        self.files.len()
    }

    /// Get a snapshot of the pool for initial sync.
    pub fn snapshot(&self) -> Vec<PoolEntry> {
        self.get_all_files()
    }

    /// Get a reference to the event bus.
    pub fn event_bus(&self) -> &PoolEventBus {
        &self.event_bus
    }
}
