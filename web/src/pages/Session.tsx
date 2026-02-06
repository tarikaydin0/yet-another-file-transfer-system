import { useState, useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import Header from '../components/Layout/Header';
import PoolGrid from '../components/Pool/PoolGrid';
import FileDropZone from '../components/Pool/FileDropZone';
import TransferList from '../components/Transfer/TransferList';
import DeviceList from '../components/Devices/DeviceList';
import QrModal from '../components/QR/QrModal';
import AnimatedContainer from '../components/Common/AnimatedContainer';

import { useWebSocket } from '../hooks/useWebSocket';
import { useDeviceStore } from '../stores/deviceStore';
import { useTransferStore } from '../stores/transferStore';
import { uploadFileToPipe } from '../services/api';

import type { PoolEntry } from '../types';

type SidePanel = 'devices' | null;

export default function Session() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const host = searchParams.get('host') || '';

  // Determine WS URL
  const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  const wsHost = host || window.location.host;
  const wsUrl = `${wsProtocol}://${wsHost}/api/ws?token=${token}`;

  const { shareFile, requestTransfer, removeFileFromPool } = useWebSocket(wsUrl);
  const { myDeviceId } = useDeviceStore();
  const transfers = useTransferStore((state) => state.transfers);
  const { updateTransfer, completeTransfer, failTransfer } = useTransferStore();

  const [sidePanel, setSidePanel] = useState<SidePanel>(null);
  const [showQr, setShowQr] = useState(false);

  const togglePanel = (panel: SidePanel) =>
    setSidePanel((prev) => (prev === panel ? null : panel));

  const pendingFilesRef = useRef<Map<string, File[]>>(new Map());
  const startedTransfersRef = useRef<Set<string>>(new Set());

  const getPendingKey = (fileName: string, fileSize: number) =>
    `${fileName}:${fileSize}`;

  const enqueuePendingFile = (file: File) => {
    const key = getPendingKey(file.name, file.size);
    const list = pendingFilesRef.current.get(key) ?? [];
    list.push(file);
    pendingFilesRef.current.set(key, list);
  };

  const dequeuePendingFile = (fileName: string, fileSize: number) => {
    const key = getPendingKey(fileName, fileSize);
    const list = pendingFilesRef.current.get(key);
    if (!list || list.length === 0) return null;
    // Return the file without removing it so it can be downloaded multiple times
    return list[0] ?? null;
  };

  // Handle file sharing
  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      for (const file of files) {
        enqueuePendingFile(file);
        shareFile(file.name, file.size);
      }
    },
    [shareFile]
  );

  // Handle file download
  const handleFileClick = useCallback(
    (entry: PoolEntry) => {
      requestTransfer(entry.metadata.file_id);
    },
    [requestTransfer]
  );

  const handleRemoveFile = useCallback((fileId: string) => {
    removeFileFromPool(fileId);
  }, [removeFileFromPool]);

  useEffect(() => {
    if (!myDeviceId) return;

    transfers.forEach((transfer) => {
      if (startedTransfersRef.current.has(transfer.transfer_id)) return;

      if (transfer.receiver_device_id === myDeviceId) {
        startedTransfersRef.current.add(transfer.transfer_id);
        const pipeUrl = `/api/pipe/${transfer.transfer_id}`;
        window.open(pipeUrl, '_blank');
        return;
      }

      if (transfer.sender_device_id === myDeviceId) {
        const file = dequeuePendingFile(transfer.file_name, transfer.file_size);
        if (!file) {
          console.warn('[YAFTS] No pending file found for transfer', transfer);
          return;
        }

        startedTransfersRef.current.add(transfer.transfer_id);

        uploadFileToPipe(transfer.transfer_id, file, {
          fileName: file.name,
          onProgress: (loaded: number) => {
            updateTransfer({
              ...transfer,
              bytes_transferred: loaded,
              status: 'in_progress',
            });
          },
        })
          .then(() => completeTransfer(transfer.transfer_id))
          .catch((e) =>
            failTransfer(
              transfer.transfer_id,
              e instanceof Error ? e.message : 'Upload failed'
            )
          );
      }
    });
  }, [transfers, myDeviceId, updateTransfer, completeTransfer, failTransfer]);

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
            onClick={() => setShowQr(true)}
            className="w-10 h-10 rounded-xl flex items-center justify-center glass-light text-slate-400 hover:text-white transition-colors"
            title="Share QR Code"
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
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* QR Modal */}
      <QrModal isOpen={showQr} onClose={() => setShowQr(false)} />
    </div>
  );
}
