// ── Shared TypeScript types mirroring Rust types ──

export type FileId = string;
export type TransferId = string;
export type DeviceId = string;
export type SessionId = string;

export interface FileMetadata {
  file_id: FileId;
  file_name: string;
  file_size: number;
  mime_type: string;
  sha256: string | null;
  owner_device_id: DeviceId;
  shared_at: string;
}

export interface ChunkInfo {
  index: number;
  offset: number;
  size: number;
  sha256: string | null;
  completed: boolean;
}

export interface ChunkManifest {
  transfer_id: TransferId;
  file_id: FileId;
  file_name: string;
  file_size: number;
  chunk_size: number;
  total_chunks: number;
  sha256: string | null;
  chunks: ChunkInfo[];
}

export interface PoolEntry {
  metadata: FileMetadata;
  chunk_manifest: ChunkManifest | null;
  download_count: number;
  is_available: boolean;
}

export interface DeviceInfo {
  device_id: DeviceId;
  device_name: string;
  ip_address: string;
  port: number;
  joined_at: string;
}

export type TransferStatus =
  | 'waiting_for_peer'
  | 'in_progress'
  | 'completed'
  | { failed: string }
  | 'cancelled';

export interface TransferInfo {
  transfer_id: TransferId;
  file_id: FileId;
  file_name: string;
  file_size: number;
  bytes_transferred: number;
  status: TransferStatus;
  sender_device_id: DeviceId;
  receiver_device_id: DeviceId | null;
  started_at: string;
  chunk_index: number | null;
  total_chunks: number | null;
}

export interface PairingPayload {
  host_ip: string;
  port: number;
  session_token: string;
  session_id: SessionId;
  cert_fingerprint: string | null;
  protocol_version: string;
}

export interface QrResponse {
  svg: string;
  pairing_url: string;
  payload_json: string;
  short_code: string;
  session_id: string;
  host_url: string;
}

// ── WebSocket message types ──

export type ServerMessage =
  | { type: 'PoolUpdated'; payload: { files: PoolEntry[] } }
  | { type: 'FileAdded'; payload: PoolEntry }
  | { type: 'FileRemoved'; payload: { file_id: FileId } }
  | { type: 'DevicesUpdated'; payload: { devices: DeviceInfo[] } }
  | { type: 'DeviceJoined'; payload: DeviceInfo }
  | { type: 'DeviceLeft'; payload: { device_id: DeviceId } }
  | { type: 'TransferProgress'; payload: TransferInfo }
  | { type: 'TransferCompleted'; payload: { transfer_id: TransferId } }
  | { type: 'TransferFailed'; payload: { transfer_id: TransferId; error: string } }
  | { type: 'SessionInfo'; payload: { session_id: SessionId; device_id: DeviceId; device_name: string } }
  | { type: 'Error'; payload: { message: string } }
  | { type: 'Pong' };

export type ClientMessage =
  | { type: 'ShareFile'; payload: { file_name: string; file_size: number } }
  | { type: 'RemoveFile'; payload: { file_id: FileId } }
  | { type: 'RequestTransfer'; payload: { file_id: FileId } }
  | { type: 'SetDeviceName'; payload: { name: string } }
  | { type: 'Ping' };
