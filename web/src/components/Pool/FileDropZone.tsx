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

  const rootProps = getRootProps();

  return (
    <motion.div
      onClick={rootProps.onClick}
      onKeyDown={rootProps.onKeyDown}
      onFocus={rootProps.onFocus}
      onBlur={rootProps.onBlur}
      tabIndex={rootProps.tabIndex}
      role={rootProps.role}
      ref={rootProps.ref as React.Ref<HTMLDivElement>}
      className={`relative rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors duration-200 ${
        isDragActive
          ? isDragAccept
            ? 'border-primary-400 bg-primary-400/10'
            : 'border-danger-400 bg-danger-400/10'
          : 'border-slate-600 hover:border-slate-500 bg-slate-800/30'
      }`}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <input {...getInputProps()} />

      <AnimatePresence mode="wait">
        {isDragActive ? (
          <motion.div
            key="drag"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col items-center gap-2"
          >
            <motion.span
              className="text-4xl"
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
            >
              📥
            </motion.span>
            <p className="text-primary-300 font-medium">Drop files here</p>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col items-center gap-2"
          >
            <span className="text-4xl">📁</span>
            <p className="text-slate-300 font-medium">
              Drag & drop files to share
            </p>
            <p className="text-sm text-slate-500">or click to browse</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated border glow on drag */}
      {isDragActive && (
        <motion.div
          className="absolute inset-0 rounded-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            boxShadow: '0 0 30px rgba(56, 189, 248, 0.2), inset 0 0 30px rgba(56, 189, 248, 0.05)',
          }}
        />
      )}
    </motion.div>
  );
}
