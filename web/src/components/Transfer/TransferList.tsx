import { motion, AnimatePresence } from 'framer-motion';
import { useTransferStore } from '../../stores/transferStore';
import { formatFileSize } from '../../services/api';
import type { TransferInfo } from '../../types';

export default function TransferList() {
  const { transfers } = useTransferStore();

  if (transfers.length === 0) {
    return (
      <div className="text-center py-4 text-[#00E5FF]/40 text-xs font-mono uppercase tracking-widest border border-dashed border-[#172554] bg-[#020617]/50">
        // NO ACTIVE TRANSFERS //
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
      className="hud-panel p-3 font-mono relative overflow-hidden group"
    >
      <div className="flex items-center justify-between mb-2 relative z-10">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-sm text-[#00E5FF]">↳</span>
          <span className="text-xs font-medium text-[#E0F7FA] truncate tracking-wide">
            {transfer.file_name}
          </span>
        </div>
        <span className={`text-[10px] uppercase font-bold tracking-widest ${statusColor}`}>
          [{statusText}]
        </span>
      </div>

      {/* Progress bar */}
      <div className="relative h-1.5 bg-[#020617] border border-[#172554]">
        <motion.div
          className="absolute inset-y-0 left-0 bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
        {transfer.status === 'in_progress' && (
          <div
            className="absolute inset-0 w-full h-full opacity-30"
            style={{
              backgroundImage: 'linear-gradient(45deg, transparent 25%, #fff 25%, #fff 50%, transparent 50%, transparent 75%, #fff 75%)',
              backgroundSize: '10px 10px',
            }}
          />
        )}
      </div>

      <div className="flex items-center justify-between mt-1 text-[10px] uppercase text-[#00E5FF]/60">
        <span>
          {formatFileSize(transfer.bytes_transferred)} / {formatFileSize(transfer.file_size)}
        </span>
        <span className="text-[#00E5FF]">{progress.toFixed(1)}%</span>
      </div>

      {/* Active pulse background */}
      {transfer.status === 'in_progress' && (
        <div className="absolute inset-0 bg-[#00E5FF]/5 animate-pulse pointer-events-none" />
      )}
    </motion.div>
  );
}

function getStatusText(status: TransferInfo['status']): string {
  if (typeof status === 'string') {
    switch (status) {
      case 'waiting_for_peer': return 'STANDBY';
      case 'in_progress': return 'TRANSMIT';
      case 'completed': return 'DONE';
      case 'cancelled': return 'ABORT';
      default: return status;
    }
  }
  if ('failed' in status) return 'Failed';
  return 'Unknown';
}

function getStatusColor(status: TransferInfo['status']): string {
  if (typeof status === 'string') {
    switch (status) {
      case 'waiting_for_peer': return 'text-yellow-400';
      case 'in_progress': return 'text-[#00E5FF] animate-pulse';
      case 'completed': return 'text-green-400';
      case 'cancelled': return 'text-slate-500';
      default: return 'text-slate-500';
    }
  }
  return 'text-red-500';
}
