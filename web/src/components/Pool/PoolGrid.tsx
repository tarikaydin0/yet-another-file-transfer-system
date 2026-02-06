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
        className="flex flex-col items-center justify-center py-16 text-slate-400"
      >
        <motion.div
          className="text-6xl mb-4"
          animate={{ y: [0, -8, 0] }}
          transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
        >
          📂
        </motion.div>
        <p className="text-lg font-medium">No files shared yet</p>
        <p className="text-sm mt-1">Drag & drop files or click the upload button</p>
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
      className="glass-light rounded-xl p-4 cursor-pointer group relative overflow-hidden"
      onClick={onClick}
    >
      {/* Hover glow */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-br from-primary-400/5 to-accent-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
      />

      <div className="relative z-10">
        {/* Icon + Name */}
        <div className="flex items-start gap-3">
          <span className="text-2xl flex-shrink-0 mt-0.5">{icon}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white truncate">
              {metadata.file_name}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {formatFileSize(metadata.file_size)}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-700/50">
          <span className="text-xs text-slate-500">
            {entry.download_count} downloads
          </span>
          {isOwner && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              className="text-xs text-danger-400 hover:text-danger-300 font-medium"
            >
              Remove
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
