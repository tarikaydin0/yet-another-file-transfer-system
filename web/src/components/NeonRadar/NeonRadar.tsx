import React from 'react';
import { motion } from 'framer-motion';

interface NeonRadarProps {
  className?: string;
  compact?: boolean;
}

// Neon radar logo with glowing cyan concentric rings
// Pure cyan/blue color scheme - no purple
export default function NeonRadar({
  className = '',
  compact = false,
}: NeonRadarProps) {
  const size = compact ? 32 : 80;
  const ringCount = compact ? 5 : 8;
  const centerGlow = compact ? 2.5 : 5;

  // Generate ring configurations - more rings, thinner lines like the reference
  const rings = Array.from({ length: ringCount }, (_, i) => {
    const progress = (i + 1) / ringCount;
    const radius = progress * (size / 2 - 2);
    // Inner rings brighter, outer rings dimmer
    const opacity = 0.9 - progress * 0.5;
    const strokeWidth = compact 
      ? (i < 2 ? 1.5 : 0.8) 
      : (i < 2 ? 2 : 1);
    return { radius, opacity, strokeWidth };
  });

  // Circuit board node positions (decorative dots on rings)
  const nodes = compact ? [] : [
    { angle: 30, ring: 2 },
    { angle: 90, ring: 4 },
    { angle: 150, ring: 3 },
    { angle: 210, ring: 5 },
    { angle: 270, ring: 4 },
    { angle: 330, ring: 6 },
    { angle: 60, ring: 5 },
    { angle: 240, ring: 3 },
  ];

  // Circuit lines extending outward
  const circuitLines = compact ? [] : [
    { angle: 0, length: 0.95 },
    { angle: 45, length: 0.8 },
    { angle: 90, length: 0.95 },
    { angle: 135, length: 0.75 },
    { angle: 180, length: 0.95 },
    { angle: 225, length: 0.8 },
    { angle: 270, length: 0.95 },
    { angle: 315, length: 0.7 },
  ];

  const center = size / 2;

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        {/* Definitions for filters */}
        <defs>
          {/* Cyan glow filter */}
          <filter id={`cyanGlow-${compact ? 'c' : 'f'}`} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation={compact ? 1 : 2} result="blur" />
            <feFlood floodColor="#00E5FF" floodOpacity="0.6" />
            <feComposite in2="blur" operator="in" />
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Center bright glow filter */}
          <filter id={`centerGlow-${compact ? 'c' : 'f'}`} x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation={compact ? 4 : 8} result="blur1" />
            <feFlood floodColor="#00E5FF" floodOpacity="0.8" />
            <feComposite in2="blur1" operator="in" result="glow1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation={compact ? 2 : 4} result="blur2" />
            <feMerge>
              <feMergeNode in="glow1" />
              <feMergeNode in="blur2" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Radial gradient - pure cyan, no purple */}
          <radialGradient id={`bgGlow-${compact ? 'c' : 'f'}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.25" />
            <stop offset="50%" stopColor="#00BCD4" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#006064" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Background ambient glow - pure cyan */}
        <circle
          cx={center}
          cy={center}
          r={size / 2}
          fill={`url(#bgGlow-${compact ? 'c' : 'f'})`}
        />

        {/* Circuit lines */}
        {circuitLines.map((line, i) => {
          const rad = (line.angle * Math.PI) / 180;
          const endX = center + Math.cos(rad) * (size / 2 - 2) * line.length;
          const endY = center + Math.sin(rad) * (size / 2 - 2) * line.length;
          return (
            <line
              key={`line-${i}`}
              x1={center}
              y1={center}
              x2={endX}
              y2={endY}
              stroke="#00E5FF"
              strokeWidth={0.5}
              strokeOpacity={0.15}
            />
          );
        })}

        {/* Concentric rings - pure cyan neon */}
        {rings.map((ring, i) => (
          <motion.circle
            key={`ring-${i}`}
            cx={center}
            cy={center}
            r={ring.radius}
            fill="none"
            stroke="#00E5FF"
            strokeWidth={ring.strokeWidth}
            opacity={ring.opacity}
            filter={`url(#cyanGlow-${compact ? 'c' : 'f'})`}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{
              duration: 0.4,
              delay: i * 0.06,
              ease: 'easeOut',
            }}
          />
        ))}

        {/* Circuit nodes (small dots) */}
        {nodes.map((node, i) => {
          const ringData = rings[node.ring];
          if (!ringData) return null;
          const rad = (node.angle * Math.PI) / 180;
          const x = center + Math.cos(rad) * ringData.radius;
          const y = center + Math.sin(rad) * ringData.radius;
          return (
            <circle
              key={`node-${i}`}
              cx={x}
              cy={y}
              r={1.5}
              fill="#00E5FF"
              opacity={0.7}
            />
          );
        })}

        {/* Center glowing core - bright cyan/white */}
        <circle
          cx={center}
          cy={center}
          r={centerGlow * 1.5}
          fill="#00E5FF"
          opacity={0.4}
          filter={`url(#centerGlow-${compact ? 'c' : 'f'})`}
        />
        
        <motion.circle
          cx={center}
          cy={center}
          r={centerGlow}
          fill="#B2EBF2"
          filter={`url(#centerGlow-${compact ? 'c' : 'f'})`}
          animate={{ 
            opacity: [0.9, 1, 0.9],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* Inner bright white core */}
        <circle
          cx={center}
          cy={center}
          r={centerGlow * 0.4}
          fill="white"
        />
      </svg>
    </div>
  );
}
