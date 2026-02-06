import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';

interface FileDropZoneProps {
  onFilesSelected: (files: File[]) => void;
}

export default function FileDropZone({ onFilesSelected }: FileDropZoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        onFilesSelected(acceptedFiles);
      }
    },
    [onFilesSelected]
  );

  const { getRootProps, getInputProps, isDragActive, isDragAccept } = useDropzone({
    onDrop,
    multiple: true,
  });

  const rootProps = getRootProps({
    className: `relative border border-dashed p-12 text-center cursor-pointer transition-all duration-300 group overflow-hidden ${
      isDragActive
        ? isDragAccept
          ? 'border-[#00E5FF] bg-[#00E5FF]/5'
          : 'border-red-500 bg-red-500/10'
        : 'border-slate-700 bg-[rgba(2,6,23,0.6)] hover:border-[#00E5FF]/50 hover:bg-[#00E5FF]/5'
    }`,
  });

  return (
    <motion.div
      {...rootProps}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <input {...getInputProps()} />

      {/* HUD Corner Marks */}
      <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-[#00E5FF]/50 group-hover:border-[#00E5FF] transition-colors" />
      <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-[#00E5FF]/50 group-hover:border-[#00E5FF] transition-colors" />
      <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-[#00E5FF]/50 group-hover:border-[#00E5FF] transition-colors" />
      <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-[#00E5FF]/50 group-hover:border-[#00E5FF] transition-colors" />

      <AnimatePresence mode="wait">
        {isDragActive ? (
          <motion.div
            key="drag"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-4 py-8"
          >
            <motion.div
              className="text-[#00E5FF] text-6xl"
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              ⤓
            </motion.div>
            <p className="text-[#00E5FF] font-mono tracking-widest uppercase">Initiate Data Uplink</p>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="w-16 h-16 border border-slate-600 flex items-center justify-center group-hover:border-[#00E5FF] group-hover:shadow-[0_0_15px_rgba(0,229,255,0.3)] transition-all">
              <span className="text-2xl opacity-50 group-hover:opacity-100 group-hover:text-[#00E5FF] transition-all">＋</span>
            </div>
            <div>
              <p className="text-[#E0F7FA] font-mono text-lg tracking-wide group-hover:text-[#00E5FF] transition-colors">
                DROP FILES TO UPLOAD
              </p>
              <p className="text-xs text-slate-500 uppercase tracking-widest mt-2 group-hover:text-[#00E5FF]/70 transition-colors">
                [ Click to Browse System ]
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
