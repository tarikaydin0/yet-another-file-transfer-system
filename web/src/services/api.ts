import type { QrResponse, PoolEntry, DeviceInfo, TransferInfo } from '../types';

const API_BASE = '/api';

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json();
}

// ── Pool ──

export async function getPool(): Promise<{ files: PoolEntry[]; total_count: number }> {
  return fetchJSON('/pool');
}

export async function getFile(fileId: string): Promise<PoolEntry> {
  return fetchJSON(`/pool/${fileId}`);
}

// ── Devices ──

export async function getDevices(): Promise<{ devices: DeviceInfo[]; total_count: number }> {
  return fetchJSON('/devices');
}

// ── Transfers ──

export async function getTransfers(): Promise<{ active_transfers: TransferInfo[]; total_count: number }> {
  return fetchJSON('/transfers');
}

// ── QR ──

export async function getQrCode(): Promise<QrResponse> {
  return fetchJSON('/qr');
}

export async function getQrSvg(): Promise<string> {
  const res = await fetch(`${API_BASE}/qr/svg`);
  return res.text();
}

// ── Pipe (Upload / Download) ──

export async function uploadFileToPipe(
  transferId: string,
  file: File | Blob,
  options?: {
    fileName?: string;
    chunkIndex?: number;
    onProgress?: (loaded: number, total: number) => void;
  }
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/pipe/${transferId}`);

    if (options?.fileName) {
      xhr.setRequestHeader('X-YAFTS-Filename', options.fileName);
    }
    if (options?.chunkIndex !== undefined) {
      xhr.setRequestHeader('X-YAFTS-Chunk-Index', options.chunkIndex.toString());
    }

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && options?.onProgress) {
        options.onProgress(e.loaded, e.total);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
      }
    };

    xhr.onerror = () => reject(new Error('Upload network error'));
    xhr.ontimeout = () => reject(new Error('Upload timeout'));

    xhr.send(file);
  });
}

export async function downloadFromPipe(
  transferId: string,
  onProgress?: (loaded: number, total: number) => void
): Promise<Blob> {
  const res = await fetch(`${API_BASE}/pipe/${transferId}`);

  if (!res.ok) {
    throw new Error(`Download failed: ${res.status}`);
  }

  const contentLength = res.headers.get('Content-Length');
  const total = contentLength ? parseInt(contentLength, 10) : 0;

  if (!res.body) {
    return new Blob([await res.arrayBuffer()]);
  }

  const reader = res.body.getReader();
  const chunks: BlobPart[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    chunks.push(value);
    loaded += value.length;

    if (onProgress && total > 0) {
      onProgress(loaded, total);
    }
  }

  return new Blob(chunks);
}

// ── Utility ──

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}m ${secs}s`;
}

export function getFileIcon(mimeType: string): string {
  if (mimeType.startsWith('image/')) return '🖼️';
  if (mimeType.startsWith('video/')) return '🎬';
  if (mimeType.startsWith('audio/')) return '🎵';
  if (mimeType.startsWith('text/')) return '📄';
  if (mimeType.includes('pdf')) return '📕';
  if (mimeType.includes('zip') || mimeType.includes('compressed')) return '📦';
  if (mimeType.includes('json') || mimeType.includes('xml')) return '📋';
  return '📎';
}
