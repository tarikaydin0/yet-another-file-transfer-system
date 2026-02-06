use std::pin::Pin;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::task::{Context, Poll};

use bytes::Bytes;
use http_body::{Body, Frame};

/// A wrapper body that counts bytes as they flow through.
/// Used to track transfer progress in real-time without buffering data.
pub struct ByteCountingBody<B> {
    inner: B,
    bytes_sent: Arc<AtomicU64>,
}

impl<B> ByteCountingBody<B> {
    /// Wrap an inner body with a byte counter.
    pub fn new(inner: B, bytes_sent: Arc<AtomicU64>) -> Self {
        Self { inner, bytes_sent }
    }

    /// Get a reference to the byte counter.
    pub fn bytes_sent(&self) -> &Arc<AtomicU64> {
        &self.bytes_sent
    }
}

impl<B> Body for ByteCountingBody<B>
where
    B: Body<Data = Bytes> + Unpin,
    B::Error: std::fmt::Display,
{
    type Data = Bytes;
    type Error = B::Error;

    fn poll_frame(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>,
    ) -> Poll<Option<Result<Frame<Self::Data>, Self::Error>>> {
        let this = self.get_mut();
        let inner = Pin::new(&mut this.inner);

        match inner.poll_frame(cx) {
            Poll::Ready(Some(Ok(frame))) => {
                if let Some(data) = frame.data_ref() {
                    this.bytes_sent
                        .fetch_add(data.len() as u64, Ordering::Relaxed);
                }
                Poll::Ready(Some(Ok(frame)))
            }
            other => other,
        }
    }

    fn is_end_stream(&self) -> bool {
        self.inner.is_end_stream()
    }

    fn size_hint(&self) -> http_body::SizeHint {
        self.inner.size_hint()
    }
}
