import { useEffect, useRef, useCallback } from 'react';
import ReconnectingWebSocket from 'reconnecting-websocket';
import { usePoolStore } from '../stores/poolStore';
import { useTransferStore } from '../stores/transferStore';
import { useDeviceStore } from '../stores/deviceStore';
import type { ServerMessage, ClientMessage } from '../types';

export function useWebSocket(urlOrToken?: string) {
  const wsRef = useRef<ReconnectingWebSocket | null>(null);

  const { setFiles, addFile, removeFile } = usePoolStore();
  const { updateTransfer, completeTransfer, failTransfer } = useTransferStore();
  const { setDevices, addDevice, removeDevice, setSessionInfo, setConnected } = useDeviceStore();

  useEffect(() => {
    let url: string;
    if (urlOrToken && (urlOrToken.startsWith('ws://') || urlOrToken.startsWith('wss://'))) {
      url = urlOrToken;
    } else {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const params = new URLSearchParams();
      if (urlOrToken) params.set('token', urlOrToken);
      url = `${protocol}//${host}/api/ws?${params.toString()}`;
    }

    const ws = new ReconnectingWebSocket(url, [], {
      maxReconnectionDelay: 10000,
      minReconnectionDelay: 1000,
      reconnectionDelayGrowFactor: 1.3,
      maxRetries: 50,
    });

    ws.onopen = () => {
      console.log('[YAFTS] WebSocket connected');
      setConnected(true);
    };

    ws.onclose = () => {
      console.log('[YAFTS] WebSocket disconnected');
      setConnected(false);
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
        const message: ServerMessage = JSON.parse(event.data);
        handleMessage(message);
      } catch (e) {
        console.error('[YAFTS] Failed to parse WebSocket message:', e);
      }
    };

    ws.onerror = (error: Event) => {
      console.error('[YAFTS] WebSocket error:', error);
    };

    wsRef.current = ws;

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [urlOrToken]);

  const handleMessage = useCallback(
    (message: ServerMessage) => {
      switch (message.type) {
        case 'PoolUpdated':
          setFiles(message.payload.files);
          break;
        case 'FileAdded':
          addFile(message.payload);
          break;
        case 'FileRemoved':
          removeFile(message.payload.file_id);
          break;
        case 'DevicesUpdated':
          setDevices(message.payload.devices);
          break;
        case 'DeviceJoined':
          addDevice(message.payload);
          break;
        case 'DeviceLeft':
          removeDevice(message.payload.device_id);
          break;
        case 'TransferProgress':
          updateTransfer(message.payload);
          break;
        case 'TransferCompleted':
          completeTransfer(message.payload.transfer_id);
          break;
        case 'TransferFailed':
          failTransfer(message.payload.transfer_id, message.payload.error);
          break;
        case 'SessionInfo':
          setSessionInfo(
            message.payload.session_id,
            message.payload.device_id,
            message.payload.device_name
          );
          break;
        case 'Error':
          console.error('[YAFTS] Server error:', message.payload.message);
          break;
        case 'Pong':
          break;
      }
    },
    [setFiles, addFile, removeFile, setDevices, addDevice, removeDevice, updateTransfer, completeTransfer, failTransfer, setSessionInfo]
  );

  const sendMessage = useCallback((message: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const shareFile = useCallback(
    (fileName: string, fileSize: number) => {
      sendMessage({
        type: 'ShareFile',
        payload: { file_name: fileName, file_size: fileSize },
      });
    },
    [sendMessage]
  );

  const removeFileFromPool = useCallback(
    (fileId: string) => {
      sendMessage({
        type: 'RemoveFile',
        payload: { file_id: fileId },
      });
    },
    [sendMessage]
  );

  const requestTransfer = useCallback(
    (fileId: string) => {
      sendMessage({
        type: 'RequestTransfer',
        payload: { file_id: fileId },
      });
    },
    [sendMessage]
  );

  return {
    sendMessage,
    shareFile,
    removeFileFromPool,
    requestTransfer,
  };
}
