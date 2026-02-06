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
      className="flex items-center gap-3 glass-light rounded-lg p-3"
    >
      {/* Device avatar */}
      <motion.div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
          isMe
            ? 'bg-gradient-to-br from-primary-400 to-accent-500'
            : 'bg-slate-700'
        }`}
        whileHover={{ scale: 1.1 }}
      >
        {isMe ? '🏠' : '💻'}
      </motion.div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-white truncate">
            {device.device_name}
          </p>
          {isMe && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary-500/20 text-primary-300 font-medium">
              You
            </span>
          )}
        </div>
        {device.ip_address && (
          <p className="text-xs text-slate-500">{device.ip_address}</p>
        )}
      </div>

      {/* Online indicator */}
      <div className="w-2 h-2 rounded-full bg-success-400" />
    </motion.div>
  );
}
