import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Html5Qrcode } from 'html5-qrcode';
import type { PairingPayload } from '../../types';

interface QrScannerProps {
  onScanResult: (payload: PairingPayload) => void;
  onClose: () => void;
}

export default function QrScanner({ onScanResult, onClose }: QrScannerProps) {
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startScanning();
    return () => {
      stopScanning();
    };
  }, []);

  async function startScanning() {
    try {
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;
      setScanning(true);

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          try {
            // Try URL format first (new format)
            const url = new URL(decodedText);
            const token = url.searchParams.get('token');
            if (token) {
              const payload: PairingPayload = {
                host_ip: url.hostname,
                port: parseInt(url.port || (url.protocol === 'https:' ? '443' : '80'), 10),
                session_token: token,
                session_id: '',
                cert_fingerprint: null,
                protocol_version: '1',
              };
              stopScanning();
              onScanResult(payload);
              return;
            }
          } catch {
            // Not a URL, try JSON format (legacy)
          }
          try {
            const payload: PairingPayload = JSON.parse(decodedText);
            if (payload.host_ip && payload.port && payload.session_token) {
              stopScanning();
              onScanResult(payload);
            }
          } catch {
            setError('Invalid QR code format');
          }
        },
        () => {} // ignore scan errors
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Camera access denied');
      setScanning(false);
    }
  }

  async function stopScanning() {
    try {
      if (scannerRef.current?.isScanning) {
        await scannerRef.current.stop();
      }
    } catch {
      // Ignore cleanup errors
    }
    setScanning(false);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="glass rounded-2xl p-6 max-w-sm w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Scan QR Code</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Scanner viewport */}
        <div
          id="qr-reader"
          ref={containerRef}
          className="rounded-lg overflow-hidden mb-4"
          style={{ minHeight: 280 }}
        />

        {/* Scanning indicator */}
        {scanning && (
          <motion.div
            className="flex items-center justify-center gap-2 text-primary-400"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            <div className="w-2 h-2 rounded-full bg-primary-400" />
            <span className="text-sm">Scanning...</span>
          </motion.div>
        )}

        {error && (
          <p className="text-center text-sm text-danger-400 mt-2">
            {error}
          </p>
        )}
      </motion.div>
    </motion.div>
  );
}
