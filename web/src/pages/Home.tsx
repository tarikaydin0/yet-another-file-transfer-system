import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AnimatedContainer, { StaggerContainer, StaggerChild } from '../components/Common/AnimatedContainer';
import Button from '../components/Common/Button';
import QrScanner from '../components/QR/QrScanner';
import NeonRadar from '../components/NeonRadar/NeonRadar';
import type { PairingPayload } from '../types';

// SVG Icons - matching the app's neon style
const HostIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {/* Server/Host icon */}
    <rect x="2" y="3" width="20" height="6" rx="1" />
    <rect x="2" y="13" width="20" height="6" rx="1" />
    <circle cx="6" cy="6" r="1" fill="currentColor" />
    <circle cx="6" cy="16" r="1" fill="currentColor" />
    <path d="M10 6h8" />
    <path d="M10 16h8" />
  </svg>
);

const ScanQRIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {/* Camera/Scan icon */}
    <path d="M3 7V5a2 2 0 0 1 2-2h2" />
    <path d="M17 3h2a2 2 0 0 1 2 2v2" />
    <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
    <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
    <rect x="7" y="7" width="10" height="10" rx="1" />
    <path d="M12 7v10" />
    <path d="M7 12h10" />
  </svg>
);

const CodeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {/* Key/Code icon */}
    <path d="M12 2L2 7l10 5 10-5-10-5z" />
    <path d="M2 17l10 5 10-5" />
    <path d="M2 12l10 5 10-5" />
  </svg>
);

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
          className="flex flex-col items-center mb-6 sm:mb-10"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          <motion.div
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-900/80 border border-cyan-500/30 flex items-center justify-center mb-3 sm:mb-4 shadow-2xl shadow-cyan-500/20"
          >
            <NeonRadar className="w-12 h-12 sm:w-16 sm:h-16" />
          </motion.div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">YAFTS</h1>
          <p className="text-sm sm:text-base text-slate-400 mt-1">Yet Another File Transfer System</p>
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
                <div className="w-12 h-12 rounded-xl bg-slate-800/80 border border-[#00E5FF]/40 flex items-center justify-center text-[#00E5FF] group-hover:border-[#00E5FF] group-hover:shadow-[0_0_15px_#00E5FF30] transition-all">
                  <HostIcon />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-white">Host Session</h2>
                  <p className="text-xs sm:text-sm text-slate-400">Share files from this device</p>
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
                <div className="w-12 h-12 rounded-xl bg-slate-800/80 border border-[#00E5FF]/40 flex items-center justify-center text-[#00E5FF] group-hover:border-[#00E5FF] group-hover:shadow-[0_0_15px_#00E5FF30] transition-all">
                  <ScanQRIcon />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-white">Scan QR Code</h2>
                  <p className="text-xs sm:text-sm text-slate-400">Join a session with camera</p>
                </div>
              </div>
            </motion.div>
          </StaggerChild>

          {/* Join via Code */}
          <StaggerChild>
            <div className="glass rounded-2xl p-4 sm:p-6">
              <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-slate-800/80 border border-[#00E5FF]/40 flex items-center justify-center text-[#00E5FF]">
                  <CodeIcon />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-white">Enter Code</h2>
                  <p className="text-xs sm:text-sm text-slate-400">Join with a pairing code</p>
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleJoinWithCode()}
                  placeholder="YAFTS-XXXX"
                  className="flex-1 bg-slate-800/60 border border-slate-700 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 text-white text-xs sm:text-sm font-mono placeholder-slate-500 focus:outline-none focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF]/50 transition-colors"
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
