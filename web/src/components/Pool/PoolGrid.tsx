import { motion, AnimatePresence } from 'framer-motion';
import { usePoolStore } from '../../stores/poolStore';
import { formatFileSize, getFileIcon } from '../../services/api';
import type { PoolEntry } from '../../types';

interface PoolGridProps {
  onFileClick: (entry: PoolEntry) => void;
  onRemoveFile: (fileId: string) => void;
  myDeviceId: string | null;
}

export default function PoolGrid({ onFileClick, onRemoveFile, myDeviceId }: PoolGridProps) {
  const { files } = usePoolStore();

  if (files.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center justify-center py-16 text-[#00E5FF]/50 font-mono"
      >
        <motion.div
          className="text-3xl mb-4 opacity-50"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
        >
          [ EMPTY_DOCK ]
        </motion.div>
        <p className="text-sm font-medium tracking-widest uppercase">No data packets shared</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
    >
      <AnimatePresence mode="popLayout">
        {files.map((entry) => (
          <PoolItem
            key={entry.metadata.file_id}
            entry={entry}
            isOwner={entry.metadata.owner_device_id === myDeviceId}
            onClick={() => onFileClick(entry)}
            onRemove={() => onRemoveFile(entry.metadata.file_id)}
          />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}

interface PoolItemProps {
  entry: PoolEntry;
  isOwner: boolean;
  onClick: () => void;
  onRemove: () => void;
}

function PoolItem({ entry, isOwner, onClick, onRemove }: PoolItemProps) {
  const { metadata } = entry;
  const icon = getFileIcon(metadata.mime_type);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.8, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.8, y: -20 }}
      whileHover={{ scale: 1.03, y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className="hud-panel-light p-4 cursor-pointer group relative overflow-hidden transition-all duration-300 hover:border-[#00E5FF] hover:shadow-[0_0_20px_rgba(0,229,255,0.15)]"
      onClick={onClick}
    >
      {/* Corner markers */}
      <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#00E5FF]/30 group-hover:border-[#00E5FF] transition-colors" />
      <div className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#00E5FF]/30 group-hover:border-[#00E5FF] transition-colors" />

      <div className="relative z-10 flex flex-col h-full font-mono">
        {/* Header */}
        <div className="flex justify-between items-start mb-3 border-b border-[#172554] pb-2">
          <span className="text-[10px] text-[#00E5FF] uppercase tracking-wider">
            {metadata.mime_type.split('/')[1] || 'FILE'}
          </span>
          <span className="text-xs text-[#E0F7FA]/70">
            {formatFileSize(metadata.file_size)}
          </span>
        </div>

        {/* Content */}
        <div className="flex items-center gap-4 flex-1">
          <span className="text-2xl text-[#00E5FF]/80 group-hover:text-[#00E5FF] transition-colors">{icon}</span>
          <p className="text-sm text-[#E0F7FA] truncate font-medium">
            {metadata.file_name}
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between mt-4">
          <div className="flex flex-col">
            <span className="text-[10px] text-[#00E5FF]/50 uppercase">DL Count</span>
            <span className="text-xs text-[#00E5FF]">{entry.download_count}</span>
          </div>
          {isOwner && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              className="px-2 py-1 text-[10px] border border-red-500/50 text-red-500 hover:bg-red-500 hover:text-white uppercase tracking-wider transition-colors"
            >
              Purge
            </motion.button>
          )}
        </div>
      </div>

      {/* Hover scanline */}
      <div
        className="absolute inset-0 bg-[#00E5FF]/5 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-300"
        style={{ backgroundImage: 'linear-gradient(rgba(0,229,255,0.08) 1px, transparent 1px)', backgroundSize: '100% 3px' }}
      />
    </motion.div>
  );
}
