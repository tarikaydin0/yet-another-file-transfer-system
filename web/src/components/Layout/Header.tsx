import { motion } from 'framer-motion';
import { useDeviceStore } from '../../stores/deviceStore';

export default function Header() {
  const { connected, myDeviceName, devices } = useDeviceStore();

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="glass sticky top-0 z-50 px-6 py-3"
    >
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <motion.div
            className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-400 to-accent-500 flex items-center justify-center"
            whileHover={{ rotate: 180, scale: 1.1 }}
            transition={{ duration: 0.4 }}
          >
            <span className="text-white font-bold text-sm">Y</span>
          </motion.div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">YAFTS</h1>
            <p className="text-xs text-slate-400 -mt-0.5">File Transfer System</p>
          </div>
        </div>

        {/* Status */}
        <div className="flex items-center gap-4">
          {myDeviceName && (
            <span className="text-sm text-slate-300 hidden sm:block">
              {myDeviceName}
            </span>
          )}

          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400">{devices.length} devices</span>
          </div>

          {/* Connection indicator */}
          <div className="flex items-center gap-2">
            <motion.div
              className={`w-2.5 h-2.5 rounded-full ${
                connected ? 'bg-success-400' : 'bg-danger-400'
              }`}
              animate={connected ? { scale: [1, 1.2, 1] } : {}}
              transition={{ repeat: Infinity, duration: 2 }}
            />
            <span className="text-xs text-slate-400">
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
