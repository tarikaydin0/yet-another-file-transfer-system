import { motion } from 'framer-motion';
import { formatFileSize } from '../../services/api';

interface ProgressBarProps {
  progress: number; // 0-100
  bytesTransferred?: number;
  totalBytes?: number;
  variant?: 'primary' | 'success' | 'warning' | 'danger';
  showLabel?: boolean;
  animate?: boolean;
}

const colorMap = {
  primary: 'bg-[#00E5FF] shadow-[0_0_10px_#00E5FF]',
  success: 'bg-green-500 shadow-[0_0_10px_#22c55e]',
  warning: 'bg-yellow-500 shadow-[0_0_10px_#eab308]',
  danger: 'bg-red-500 shadow-[0_0_10px_#ef4444]',
};

export default function ProgressBar({
  progress,
  bytesTransferred,
  totalBytes,
  variant = 'primary',
  showLabel = true,
  animate = true,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <div className="w-full font-mono">
      <div className="relative h-3 bg-[#020617] border border-slate-700/50 overflow-hidden">
        {/* Empty-space grid pattern */}
        <div
          className="absolute inset-0 opacity-20"
          style={{ backgroundImage: 'linear-gradient(90deg, transparent 50%, rgba(255,255,255,0.08) 50%)', backgroundSize: '10px 100%' }}
        />
        <motion.div
          className={`absolute inset-y-0 left-0 ${colorMap[variant]}`}
          initial={animate ? { width: 0 } : { width: `${clamped}%` }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          {/* Animated stripes */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: 'linear-gradient(45deg, transparent 25%, rgba(255,255,255,0.25) 25%, rgba(255,255,255,0.25) 50%, transparent 50%, transparent 75%, rgba(255,255,255,0.25) 75%)',
              backgroundSize: '20px 20px',
              animation: 'progress-stripes 1s linear infinite',
            }}
          />
        </motion.div>
      </div>

      {showLabel && (
        <div className="flex items-center justify-between mt-1 text-[10px] tracking-wider uppercase text-[#00E5FF]/70">
          <span>
            {bytesTransferred != null && totalBytes != null
              ? `${formatFileSize(bytesTransferred)} / ${formatFileSize(totalBytes)}`
              : 'UPLOADING...'}
          </span>
          <span className="text-[#00E5FF] font-bold">{clamped.toFixed(0)}%</span>
        </div>
      )}
    </div>
  );
}
