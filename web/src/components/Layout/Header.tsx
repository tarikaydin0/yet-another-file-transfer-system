import { motion } from 'framer-motion';
import { useDeviceStore } from '../../stores/deviceStore';

export default function Header() {
  const { connected, myDeviceName, devices } = useDeviceStore();

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="sticky top-0 z-50 px-6 py-4"
    >
      <div className="hud-panel max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
        {/* Logo */}
        <div className="flex items-center gap-4">
          <motion.div
            className="w-10 h-10 border border-[#00E5FF] flex items-center justify-center bg-[#00E5FF]/10 relative"
            whileHover={{ scale: 1.05 }}
          >
            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00E5FF]" />
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00E5FF]" />
            <span className="text-[#00E5FF] font-mono font-bold text-xl tracking-tighter">Y</span>
          </motion.div>
          <div>
            <h1 className="text-xl font-mono font-bold text-[#E0F7FA] tracking-widest glitch-text" data-text="YAFTS">YAFTS</h1>
            <div className="flex items-center gap-2">
              <div className="h-[1px] w-8 bg-[#00E5FF]/50" />
              <p className="text-[10px] text-[#00E5FF]/70 uppercase tracking-widest">Sys_Transfer_V1</p>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="flex items-center gap-6 font-mono text-sm">
          {myDeviceName && (
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-[10px] text-slate-500 uppercase">Host ID</span>
              <span className="text-[#E0F7FA]">{myDeviceName}</span>
            </div>
          )}

          <div className="hidden sm:flex flex-col items-end">
            <span className="text-[10px] text-slate-500 uppercase">Network</span>
            <span className="text-[#00E5FF]">{devices.length} Nodes</span>
          </div>

          {/* Connection indicator */}
          <div className="flex items-center gap-3 border-l border-slate-700 pl-6">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-slate-500 uppercase">Status</span>
              <span className={`text-xs ${connected ? 'text-green-400' : 'text-red-400'}`}>
                {connected ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>
            <div className={`w-3 h-3 ${connected ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-red-500 shadow-[0_0_10px_#ef4444]'} animate-pulse`} />
          </div>
        </div>
      </div>
    </motion.header>
  );
}
