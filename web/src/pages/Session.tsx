import { useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import Header from '../components/Layout/Header';
import PoolGrid from '../components/Pool/PoolGrid';
import FileDropZone from '../components/Pool/FileDropZone';
import TransferList from '../components/Transfer/TransferList';
import DeviceList from '../components/Devices/DeviceList';
import QrDisplay from '../components/QR/QrDisplay';
import AnimatedContainer from '../components/Common/AnimatedContainer';

import { useWebSocket } from '../hooks/useWebSocket';
import { useDeviceStore } from '../stores/deviceStore';
import { useTransferStore } from '../stores/transferStore';
import { uploadFileToPipe } from '../services/api';

import type { PoolEntry, TransferInfo } from '../types';

type SidePanel = 'devices' | 'qr' | null;

export default function Session() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const host = searchParams.get('host') || '';

  // Determine WS URL
  const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  const wsHost = host || window.location.host;
  const wsUrl = `${wsProtocol}://${wsHost}/api/ws?token=${token}`;

  useWebSocket(wsUrl);
  const { myDeviceId, connected } = useDeviceStore();
  const { updateTransfer, completeTransfer, failTransfer } = useTransferStore();

  const [sidePanel, setSidePanel] = useState<SidePanel>(null);
  const [uploading, setUploading] = useState(false);

  const togglePanel = (panel: SidePanel) =>
    setSidePanel((prev) => (prev === panel ? null : panel));

  // Handle file sharing
  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      setUploading(true);
      for (const file of files) {
        const transferId = crypto.randomUUID();
        const transferInfo: TransferInfo = {
          transfer_id: transferId,
          file_id: transferId,
          file_name: file.name,
          file_size: file.size,
          sender_device_id: myDeviceId || 'unknown',
          receiver_device_id: null,
          status: 'in_progress' as const,
          bytes_transferred: 0,
          chunk_index: null,
          total_chunks: 1,
          started_at: new Date().toISOString(),
        };
        updateTransfer(transferInfo);

        try {
          await uploadFileToPipe(transferId, file, {
            fileName: file.name,
            onProgress: (loaded: number, _total: number) => {
              updateTransfer({
                ...transferInfo,
                bytes_transferred: loaded,
              });
            },
          });
          completeTransfer(transferId);
        } catch (e) {
          failTransfer(transferId, e instanceof Error ? e.message : 'Upload failed');
        }
      }
      setUploading(false);
    },
    [myDeviceId, updateTransfer, completeTransfer, failTransfer]
  );

  // Handle file download
  const handleFileClick = useCallback((entry: PoolEntry) => {
    const pipeUrl = `/api/pipe/${entry.metadata.file_id}`;
    window.open(pipeUrl, '_blank');
  }, []);

  const handleRemoveFile = useCallback((_fileId: string) => {
    // Send WS message to remove file from pool
    // This would send a ClientMessage::RemoveFile
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <div className="flex flex-1 overflow-hidden">
        {/* Main content area */}
        <main className="flex-1 overflow-y-auto p-6">
          <AnimatedContainer delay={0.1}>
            {/* Upload area */}
            <div className="mb-6">
              <FileDropZone onFilesSelected={handleFilesSelected} />
            </div>

            {/* Pool section */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">Shared Files</h2>
                {uploading && (
                  <motion.span
                    className="text-sm text-primary-400"
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  >
                    Uploading...
                  </motion.span>
                )}
              </div>
              <PoolGrid
                onFileClick={handleFileClick}
                onRemoveFile={handleRemoveFile}
                myDeviceId={myDeviceId}
              />
            </div>

            {/* Transfers section */}
            <div>
              <h2 className="text-lg font-semibold text-white mb-4">Transfers</h2>
              <TransferList />
            </div>
          </AnimatedContainer>
        </main>

        {/* Side panel toggle buttons */}
        <div className="flex flex-col gap-2 p-2 self-start mt-4">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => togglePanel('devices')}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
              sidePanel === 'devices'
                ? 'bg-primary-500 text-white'
                : 'glass-light text-slate-400 hover:text-white'
            }`}
            title="Devices"
          >
            💻
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => togglePanel('qr')}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
              sidePanel === 'qr'
                ? 'bg-accent-500 text-white'
                : 'glass-light text-slate-400 hover:text-white'
            }`}
            title="QR Code"
          >
            📱
          </motion.button>
        </div>

        {/* Side panel */}
        <AnimatePresence>
          {sidePanel && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="overflow-hidden border-l border-slate-800"
            >
              <div className="w-80 h-full overflow-y-auto p-4">
                {sidePanel === 'devices' && (
                  <AnimatedContainer>
                    <h2 className="text-lg font-semibold text-white mb-4">Devices</h2>
                    <DeviceList />
                  </AnimatedContainer>
                )}
                {sidePanel === 'qr' && (
                  <AnimatedContainer>
                    <h2 className="text-lg font-semibold text-white mb-4">Share Session</h2>
                    <QrDisplay />
                  </AnimatedContainer>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
