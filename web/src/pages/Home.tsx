import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AnimatedContainer, { StaggerContainer, StaggerChild } from '../components/Common/AnimatedContainer';
import Button from '../components/Common/Button';
import QrScanner from '../components/QR/QrScanner';
import type { PairingPayload } from '../types';

export default function Home() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showScanner, setShowScanner] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  // Auto-redirect to session if token is in URL (server auto-open)
  useEffect(() => {
    const token = searchParams.get('token');
    if (token) {
      navigate(`/session?token=${encodeURIComponent(token)}`, { replace: true });
    }
  }, [searchParams, navigate]);

  function handleHost() {
    // Connect to local server directly
    navigate('/session');
  }

  function handleScanResult(payload: PairingPayload) {
    setShowScanner(false);
    const url = `${payload.host_ip}:${payload.port}`;
    navigate(`/session?host=${encodeURIComponent(url)}&token=${payload.session_token}`);
  }

  function handleJoinWithCode() {
    if (joinCode.trim()) {
      navigate(`/session?code=${encodeURIComponent(joinCode.trim())}`);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <AnimatedContainer className="w-full max-w-lg">
        {/* Logo */}
        <motion.div
          className="flex flex-col items-center mb-10"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          <motion.div
            className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-400 to-accent-500 flex items-center justify-center mb-4 shadow-2xl shadow-primary-500/30"
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }}
          >
            <span className="text-white font-bold text-3xl">Y</span>
          </motion.div>
          <h1 className="text-3xl font-bold text-white tracking-tight">YAFTS</h1>
          <p className="text-slate-400 mt-1">Yet Another File Transfer System</p>
        </motion.div>

        {/* Action Cards */}
        <StaggerContainer className="space-y-4" staggerDelay={0.15}>
          {/* Host Session */}
          <StaggerChild>
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="glass rounded-2xl p-6 cursor-pointer group"
              onClick={handleHost}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center group-hover:shadow-lg group-hover:shadow-primary-500/30 transition-shadow">
                  <span className="text-2xl">🖥️</span>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">Host Session</h2>
                  <p className="text-sm text-slate-400">Share files from this device</p>
                </div>
              </div>
            </motion.div>
          </StaggerChild>

          {/* Join via QR */}
          <StaggerChild>
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="glass rounded-2xl p-6 cursor-pointer group"
              onClick={() => setShowScanner(true)}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center group-hover:shadow-lg group-hover:shadow-accent-500/30 transition-shadow">
                  <span className="text-2xl">📸</span>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">Scan QR Code</h2>
                  <p className="text-sm text-slate-400">Join a session with camera</p>
                </div>
              </div>
            </motion.div>
          </StaggerChild>

          {/* Join via Code */}
          <StaggerChild>
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
                  <span className="text-2xl">🔑</span>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">Enter Code</h2>
                  <p className="text-sm text-slate-400">Join with a pairing code</p>
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleJoinWithCode()}
                  placeholder="YAFTS-XXXX"
                  className="flex-1 bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm font-mono placeholder-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/50 transition-colors"
                />
                <Button
                  variant="primary"
                  onClick={handleJoinWithCode}
                  disabled={!joinCode.trim()}
                >
                  Join
                </Button>
              </div>
            </div>
          </StaggerChild>
        </StaggerContainer>

        {/* Footer */}
        <motion.p
          className="text-center text-xs text-slate-600 mt-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          Secure • Fast • No cloud needed
        </motion.p>
      </AnimatedContainer>

      {/* QR Scanner Modal */}
      {showScanner && (
        <QrScanner
          onScanResult={handleScanResult}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}
