import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getQrCode } from '../../services/api';
import type { QrResponse } from '../../types';

interface QrModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function QrModal({ isOpen, onClose }: QrModalProps) {
  const [qrData, setQrData] = useState<QrResponse | null>(null);

  // Ensure SVG renders cleanly inside container
  function normalizeSvg(svg: string) {
    // Add inline sizing and display rules to the top-level <svg> element to avoid
    // whitespace and alignment issues from exported SVGs.
    return svg.replace(/<svg(\s|>)/i, '<svg style="display:block;width:100%;height:100%;"$1');
  }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadQr();
    }

    // Reset copied state on open/close
    if (!isOpen) setCopied(false);
  }, [isOpen]);

  async function loadQr() {
    try {
      setLoading(true);
      setError(null);
      const data = await getQrCode();
      setQrData(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load QR code');
    } finally {
      setLoading(false);
    }
  }

  async function copyUrl() {
    if (!qrData) return;
    try {
      await navigator.clipboard.writeText(qrData.pairing_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center"
          onClick={onClose}
        >
          {/* Blur backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Modal */}
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.85, opacity: 0, y: 30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="relative glass rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl shadow-primary-500/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-700/50 hover:bg-slate-600/50 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            >
              ✕
            </button>

            {/* Title */}
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-white">Share Session</h2>
              <p className="text-sm text-slate-400 mt-1">
                Scan with a phone camera to join
              </p>
            </div>

            {/* Content */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <motion.div
                  className="w-10 h-10 border-3 border-primary-400 border-t-transparent rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                />
              </div>
            )}

            {error && (
              <div className="text-center py-8">
                <p className="text-danger-400 text-sm mb-3">{error}</p>
                <button
                  onClick={loadQr}
                  className="text-sm text-primary-400 hover:text-primary-300 font-medium"
                >
                  Retry
                </button>
              </div>
            )}

            {!loading && !error && qrData && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center"
              >
                {/* QR Code */}
                <motion.div
                  className="bg-white rounded-2xl p-2 shadow-lg mb-6 overflow-hidden flex items-center justify-center"
                  whileHover={{ scale: 1.03 }}
                  transition={{ type: 'spring', stiffness: 400 }}
                >
                  <div
                    className="w-60 h-60"
                    // Inject normalized SVG to ensure it sizes and centers correctly
                    dangerouslySetInnerHTML={{ __html: normalizeSvg(qrData.svg) }}
                  />
                </motion.div>

                {/* Divider */}
                <div className="flex items-center gap-3 w-full mb-5">
                  <div className="flex-1 h-px bg-slate-700" />
                  <span className="text-xs text-slate-500 uppercase tracking-wider">or</span>
                  <div className="flex-1 h-px bg-slate-700" />
                </div>

                {/* Short code */}
                <div className="text-center mb-5">
                  <p className="text-xs text-slate-400 mb-2">Enter this code manually:</p>
                  <motion.div
                    className="inline-block px-5 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700"
                    whileHover={{ scale: 1.05 }}
                  >
                    <span className="text-2xl font-mono font-bold text-primary-400 tracking-[0.2em]">
                      {qrData.short_code}
                    </span>
                  </motion.div>
                </div>

                {/* URL copy */}
                <motion.button
                  onClick={copyUrl}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-800/60 border border-slate-700 hover:border-slate-600 text-sm text-slate-400 hover:text-slate-300 transition-colors flex items-center justify-center gap-2"
                >
                  {copied ? (
                    <>
                      <span className="text-success-400">✓</span>
                      <span className="text-success-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <span>📋</span>
                      <span className="truncate">{qrData.pairing_url}</span>
                    </>
                  )}
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
