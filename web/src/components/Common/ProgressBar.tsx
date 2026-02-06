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
  primary: 'from-primary-500 to-primary-400',
  success: 'from-success-500 to-success-400',
  warning: 'from-warning-500 to-warning-400',
  danger: 'from-danger-500 to-danger-400',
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
    <div className="w-full">
      <div className="relative h-2 bg-slate-700 rounded-full overflow-hidden">
        <motion.div
          className={`absolute inset-y-0 left-0 bg-gradient-to-r ${colorMap[variant]} rounded-full`}
          initial={animate ? { width: 0 } : { width: `${clamped}%` }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
      </div>

      {showLabel && (
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-slate-400">
            {bytesTransferred != null && totalBytes != null
              ? `${formatFileSize(bytesTransferred)} / ${formatFileSize(totalBytes)}`
              : `${clamped.toFixed(1)}%`}
          </span>
          <span className="text-xs text-slate-400">{clamped.toFixed(0)}%</span>
        </div>
      )}
    </div>
  );
}
