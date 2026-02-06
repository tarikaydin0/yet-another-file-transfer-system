import { motion } from 'framer-motion';
import { useDeviceStore } from '../../stores/deviceStore';
import { useUIStore } from '../../stores/uiStore';
import NeonRadar from '../NeonRadar/NeonRadar';

// SVG Icons
const DevicesIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {/* Multiple devices icon - laptop + phone */}
    <rect x="2" y="4" width="14" height="10" rx="1" />
    <path d="M2 14h14" />
    <rect x="16" y="8" width="6" height="12" rx="1" />
    <path d="M19 19h.01" />
  </svg>
);

const ShareQRIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {/* QR code pattern */}
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="3" height="3" />
    <path d="M18 14h3v3" />
    <path d="M14 18v3h3" />
  </svg>
);

export default function Header() {
  const { connected, myDeviceName, devices } = useDeviceStore();
  const { sidePanel, togglePanel, setShowQr } = useUIStore();

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="sticky top-0 z-50 px-3 sm:px-6 py-2 sm:py-4"
    >
      {/* Outer container - buttons on RIGHT side, outside hud-panel */}
      <div className="max-w-7xl mx-auto flex items-stretch gap-3">
        
        {/* HUD Panel - main content */}
        <div className="hud-panel flex-1 flex items-center justify-between px-3 sm:px-6 py-2 sm:py-3">
          {/* Logo + Title */}
          <div className="flex items-center gap-4">
            <motion.div
              className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center bg-[#00E5FF]/6 relative"
              whileHover={{ scale: 1.05 }}
            >
              <div className="absolute inset-0 rounded-md border border-[#00E5FF]/20" />
              <div className="relative z-10">
                {/* Neon radar logo */}
                <NeonRadar className="w-6 h-6 sm:w-8 sm:h-8" compact />
              </div>
            </motion.div>

            <div className="flex flex-col min-w-0">
              <h1 className="text-base sm:text-xl font-mono font-bold text-[#E0F7FA] tracking-widest glitch-text" data-text="YAFTS">YAFTS</h1>
            </div>
          </div>

          {/* Status section */}
          <div className="flex items-center gap-2 sm:gap-4 font-mono text-sm">
            {/* Network count - always visible */}
            <div className="flex flex-col items-start">
              <span className="text-[8px] sm:text-[10px] text-slate-500 uppercase">Network</span>
              <span className="text-[#00E5FF] text-[10px] sm:text-xs">{devices.length} Nodes</span>
            </div>

            {/* Status - always visible */}
            <div className="flex items-center gap-2 sm:gap-3 border-l border-slate-700 pl-2 sm:pl-4">
              <div className="flex flex-col items-end">
                <span className="text-[8px] sm:text-[10px] text-slate-500 uppercase">Status</span>
                <span className={`text-[10px] sm:text-xs ${connected ? 'text-green-400' : 'text-red-400'}`}>
                  {connected ? 'ONLINE' : 'OFFLINE'}
                </span>
              </div>
              <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${connected ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-red-500 shadow-[0_0_10px_#ef4444]'} animate-pulse`} />
            </div>
          </div>
        </div>

        {/* Action buttons - RIGHT side, OUTSIDE hud panel, same height as panel */}
        <div className="flex flex-col justify-between">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => togglePanel('devices')}
            className={`flex-1 w-8 sm:w-10 rounded-lg flex items-center justify-center transition-all ${
              sidePanel === 'devices' 
                ? 'bg-[#00E5FF] text-slate-900 shadow-[0_0_12px_#00E5FF]' 
                : 'bg-slate-900/80 border border-[#00E5FF]/40 text-[#00E5FF]/80 hover:text-[#00E5FF] hover:border-[#00E5FF] hover:shadow-[0_0_8px_#00E5FF40]'
            }`}
            title="Connected Devices"
          >
            <DevicesIcon />
          </motion.button>

          <div className="h-1.5" /> {/* Spacer */}

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowQr(true)}
            className="flex-1 w-8 sm:w-10 rounded-lg flex items-center justify-center bg-slate-900/80 border border-[#00E5FF]/40 text-[#00E5FF]/80 hover:text-[#00E5FF] hover:border-[#00E5FF] hover:shadow-[0_0_8px_#00E5FF40] transition-all"
            title="Share Session (QR Code)"
          >
            <ShareQRIcon />
          </motion.button>
        </div>
      </div>
    </motion.header>
  );
}
