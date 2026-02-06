import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getQrCode } from '../../services/api';
import type { QrResponse } from '../../types';

export default function QrDisplay() {
  const [qrData, setQrData] = useState<QrResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadQr();
  }, []);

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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <motion.div
          className="w-8 h-8 border-2 border-primary-400 border-t-transparent rounded-full"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-6">
        <p className="text-danger-400 text-sm">{error}</p>
        <button
          onClick={loadQr}
          className="mt-2 text-sm text-primary-400 hover:text-primary-300"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!qrData) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center gap-4"
    >
      {/* QR Code */}
      <motion.div
        className="bg-white rounded-xl p-3"
        whileHover={{ scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 300 }}
        dangerouslySetInnerHTML={{ __html: qrData.svg }}
        style={{ width: 200, height: 200 }}
      />

      {/* Short code */}
      <div className="text-center">
        <p className="text-xs text-slate-400 mb-1">Or enter this code manually:</p>
        <motion.p
          className="text-lg font-mono font-bold text-primary-400 tracking-wider"
          whileHover={{ scale: 1.05 }}
        >
          {qrData.short_code}
        </motion.p>
      </div>

      {/* URL */}
      <p className="text-xs text-slate-500 text-center break-all">
        {qrData.host_url}
      </p>
    </motion.div>
  );
}
