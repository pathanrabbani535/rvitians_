import { useState, type ReactNode } from 'react';

interface SpatialFeatureCardProps {
  children: ReactNode;
  accentGradient?: string;
  className?: string;
}

export function SpatialFeatureCard({
  children,
  accentGradient = 'from-blue-950 via-slate-900 to-indigo-950',
  className = '',
}: SpatialFeatureCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 12,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`group relative rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br ${accentGradient} text-white overflow-hidden shadow-xl transition-transform duration-300 ease-out will-change-transform ${className}`}
      style={{
        transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transformStyle: 'preserve-3d',
      }}
    >
      {/* Subtle Architectural Coordinate Mesh */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Pointer-following Studio Rim Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(56, 189, 248, 0.22), transparent 55%)`,
        }}
      />

      <div className="relative z-10" style={{ transform: 'translateZ(26px)' }}>
        {children}
      </div>
    </div>
  );
}
