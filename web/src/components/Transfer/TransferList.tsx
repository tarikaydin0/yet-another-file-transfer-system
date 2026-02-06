import { motion, AnimatePresence } from 'framer-motion';
import { useTransferStore } from '../../stores/transferStore';
import { formatFileSize } from '../../services/api';
import type { TransferInfo } from '../../types';

export default function TransferList() {
  const { transfers } = useTransferStore();

  if (transfers.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500 text-sm">
        No active transfers
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <AnimatePresence>
        {transfers.map((transfer) => (
          <TransferItem key={transfer.transfer_id} transfer={transfer} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function TransferItem({ transfer }: { transfer: TransferInfo }) {
  const progress =
    transfer.file_size > 0
      ? (transfer.bytes_transferred / transfer.file_size) * 100
      : 0;

  const statusText = getStatusText(transfer.status);
  const statusColor = getStatusColor(transfer.status);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="glass-light rounded-lg p-4"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-sm">📄</span>
          <span className="text-sm font-medium text-white truncate">
            {transfer.file_name}
          </span>
        </div>
        <span className={`text-xs font-medium ${statusColor}`}>
          {statusText}
        </span>
      </div>

      {/* Progress bar */}
      <div className="relative h-2 bg-slate-700 rounded-full overflow-hidden">
        <motion.div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary-500 to-primary-400 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
        {/* Shimmer effect on active transfer */}
        {transfer.status === 'in_progress' && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
          />
        )}
      </div>

      <div className="flex items-center justify-between mt-2">
        <span className="text-xs text-slate-400">
          {formatFileSize(transfer.bytes_transferred)} / {formatFileSize(transfer.file_size)}
        </span>
        <span className="text-xs text-slate-400">
          {progress.toFixed(1)}%
        </span>
      </div>
    </motion.div>
  );
}

function getStatusText(status: TransferInfo['status']): string {
  if (typeof status === 'string') {
    switch (status) {
      case 'waiting_for_peer': return 'Waiting...';
      case 'in_progress': return 'Transferring';
      case 'completed': return 'Completed';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  }
  if ('failed' in status) return 'Failed';
  return 'Unknown';
}

function getStatusColor(status: TransferInfo['status']): string {
  if (typeof status === 'string') {
    switch (status) {
      case 'waiting_for_peer': return 'text-warning-400';
      case 'in_progress': return 'text-primary-400';
      case 'completed': return 'text-success-400';
      case 'cancelled': return 'text-slate-400';
      default: return 'text-slate-400';
    }
  }
  return 'text-danger-400';
}
