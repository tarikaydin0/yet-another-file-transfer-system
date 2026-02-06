use std::sync::atomic::AtomicU64;
use std::sync::Arc;

use axum::body::Body;
use tokio::sync::{mpsc, oneshot};
use uuid::Uuid;

use yafts_core::TransferId;

/// Metadata about the sender's upload.
#[derive(Debug, Clone)]
pub struct PipeSenderMeta {
    pub transfer_id: TransferId,
    pub file_name: Option<String>,
    pub file_size: Option<u64>,
    pub content_type: Option<String>,
    pub chunk_index: Option<u32>,
}

/// Holds the sender's upload body and metadata, waiting for a receiver.
pub struct PipeSender {
    pub meta: PipeSenderMeta,
    /// The upload body (stream, not buffered).
    pub body: Body,
    /// Channel for sending status messages back to the sender.
    pub status_tx: mpsc::Sender<String>,
    /// Byte counter for progress tracking.
    pub bytes_sent: Arc<AtomicU64>,
}

/// Holds a receiver waiting for a sender.
pub struct PipeReceiver {
    /// Channel through which the completed HTTP response is sent to the receiver.
    pub response_tx: oneshot::Sender<PipeResponse>,
}

/// The response constructed for the receiver.
pub struct PipeResponse {
    pub body: Body,
    pub content_type: Option<String>,
    pub content_length: Option<u64>,
    pub file_name: Option<String>,
    pub bytes_counter: Arc<AtomicU64>,
}

/// A Pipe represents a rendezvous point for one sender and one receiver.
/// Whichever party arrives first stores itself and waits. When the second
/// party arrives, the transfer is executed immediately.
pub struct Pipe {
    pub id: TransferId,
    pub sender: Option<PipeSender>,
    pub receiver: Option<PipeReceiver>,
    pub created_at: std::time::Instant,
}

impl Pipe {
    /// Create a new empty pipe.
    pub fn new(id: TransferId) -> Self {
        Self {
            id,
            sender: None,
            receiver: None,
            created_at: std::time::Instant::now(),
        }
    }

    /// Create a new pipe with a random ID.
    pub fn new_random() -> Self {
        Self::new(Uuid::new_v4())
    }

    /// Check if both sender and receiver are present.
    pub fn is_ready(&self) -> bool {
        self.sender.is_some() && self.receiver.is_some()
    }

    /// Execute the transfer: connect sender body to receiver response.
    /// Returns the status receiver (for the sender to await status messages)
    /// and the bytes counter for progress tracking.
    ///
    /// This consumes the sender and receiver from the pipe.
    pub fn transfer(&mut self) -> Option<Arc<AtomicU64>> {
        let sender = self.sender.take()?;
        let receiver = self.receiver.take()?;

        let bytes_counter = sender.bytes_sent.clone();

        // Wrap the sender's body in a ByteCountingBody
        let counting_body =
            crate::body::ByteCountingBody::new(sender.body, sender.bytes_sent.clone());

        // Build the response for the receiver
        let response = PipeResponse {
            body: Body::new(counting_body),
            content_type: sender.meta.content_type,
            content_length: sender.meta.file_size,
            file_name: sender.meta.file_name,
            bytes_counter: sender.bytes_sent,
        };

        // Send the response to the receiver (this unblocks the receiver's HTTP handler)
        let _ = receiver.response_tx.send(response);

        // Notify the sender that transfer has started
        let status_tx = sender.status_tx;
        tokio::spawn(async move {
            let _ = status_tx.send("Transfer started".to_string()).await;
        });

        Some(bytes_counter)
    }
}
