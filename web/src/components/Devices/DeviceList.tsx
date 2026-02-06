import { motion, AnimatePresence } from 'framer-motion';
import { useDeviceStore } from '../../stores/deviceStore';
import type { DeviceInfo } from '../../types';

export default function DeviceList() {
  const { devices, myDeviceId } = useDeviceStore();

  return (
    <div className="space-y-2">
      <AnimatePresence>
        {devices.map((device) => (
          <DeviceCard
            key={device.device_id}
            device={device}
            isMe={device.device_id === myDeviceId}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

function DeviceCard({ device, isMe }: { device: DeviceInfo; isMe: boolean }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, x: -20 }}
      className={`relative p-3 border font-mono transition-all duration-300 ${
        isMe
          ? 'border-[#00E5FF] bg-[#00E5FF]/10 shadow-[0_0_15px_rgba(0,229,255,0.1)]'
          : 'border-[#172554] bg-[#020617]/80 hover:border-[#00E5FF]/50'
      }`}
    >
      {/* Active Indicator Strip */}
      <div className={`absolute top-0 left-0 w-1 h-full ${isMe ? 'bg-[#00E5FF]' : 'bg-transparent'}`} />

      <div className="flex items-center gap-3 pl-2">
        {/* Icon */}
        <div className={`w-8 h-8 flex items-center justify-center border ${
          isMe ? 'border-[#00E5FF] text-[#00E5FF]' : 'border-slate-600 text-slate-500'
        }`}>
          <span className="text-xs font-bold">{device.device_name.charAt(0).toUpperCase()}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-bold truncate ${isMe ? 'text-[#00E5FF]' : 'text-[#E0F7FA]'}`}>
              {device.device_name}
            </span>
            {isMe && (
              <span className="text-[9px] bg-[#00E5FF] text-[#020617] px-1 font-bold">YOU</span>
            )}
          </div>
          {device.ip_address && (
            <span className="text-[10px] text-[#00E5FF]/50 uppercase">IP: {device.ip_address}</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
