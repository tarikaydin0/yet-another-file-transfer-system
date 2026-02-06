import type { ReactNode } from 'react';

interface CyberGridBackgroundProps {
  children: ReactNode;
}

export function CyberGridBackground({ children }: CyberGridBackgroundProps) {
  return (
    <div className="relative min-h-screen w-full bg-[#020617] text-[#E0F7FA] overflow-hidden font-mono selection:bg-[#00E5FF] selection:text-[#020617]">
      {/* Static flat grid */}
      <div
        className="fixed inset-0 z-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(#172554 1px, transparent 1px),
            linear-gradient(90deg, #172554 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      {/* Perspective floor grid */}
      <div className="fixed bottom-0 left-0 right-0 h-[40vh] z-0 pointer-events-none perspective-grid-fade">
        <div
          className="w-full h-full animate-grid-scroll"
          style={{
            backgroundImage: `
              linear-gradient(#172554 1px, transparent 1px),
              linear-gradient(90deg, #172554 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px',
            transform: 'perspective(500px) rotateX(60deg)',
            transformOrigin: 'bottom',
          }}
        />
      </div>

      {/* Ambient dome glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[50vh] bg-[#00E5FF] opacity-[0.03] blur-[100px] z-0 pointer-events-none rounded-full" />

      {/* Scanline overlay */}
      <div className="fixed inset-0 z-[50] pointer-events-none bg-[linear-gradient(to_bottom,transparent_50%,rgba(0,0,0,0.3)_50%)] bg-[length:100%_4px] opacity-[0.07]" />

      {/* Content */}
      <div className="relative z-10 w-full min-h-screen">{children}</div>
    </div>
  );
}
