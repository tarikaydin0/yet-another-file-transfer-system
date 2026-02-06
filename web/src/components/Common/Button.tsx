import { motion } from 'framer-motion';
import type { ReactNode, ButtonHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'size'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  loading?: boolean;
  children?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[rgba(0,229,255,0.1)] border border-[#00E5FF] text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#020617] shadow-[0_0_10px_rgba(0,229,255,0.2)] hover:shadow-[0_0_20px_rgba(0,229,255,0.5)]',
  secondary:
    'bg-slate-900/50 border border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200',
  danger:
    'bg-red-900/20 border border-red-500/50 text-red-500 hover:bg-red-500/10 hover:border-red-500',
  ghost:
    'bg-transparent hover:bg-slate-800/50 text-slate-400 hover:text-[#00E5FF]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-1 text-xs gap-1.5',
  md: 'px-5 py-2 text-sm gap-2',
  lg: 'px-8 py-3 text-base gap-2.5',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  icon,
  loading,
  children,
  disabled,
  className: extraClass,
  ...rest
}: ButtonProps) {
  // Destructure away onDrag and other conflicting props to avoid framer-motion type clash
  const { onDrag, onDragStart, onDragEnd, onDragOver, onAnimationStart, ...safeProps } = rest as any;
  return (
    <motion.button
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      className={`inline-flex items-center justify-center font-mono uppercase tracking-wider transition-all duration-300 ${variantClasses[variant]} ${sizeClasses[size]} ${
        disabled || loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${extraClass || ''}`}
      style={{
        clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
      }}
      disabled={disabled || loading}
      {...safeProps}
    >
      {loading ? (
        <motion.div
          className="w-4 h-4 border-2 border-current border-t-transparent rounded-full"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
        />
      ) : (
        icon
      )}
      {children}
    </motion.button>
  );
}
