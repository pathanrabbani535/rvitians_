import { useEffect, useId, useState } from 'react';

/**
 * Art-directed ultra-wide 16:9 abstract orbital technology backdrop for the Overview section.
 * Keeps the left 45% bright, calm, and spacious for foreground typography while composing
 * sweeping translucent orbital rings, curved light trails, glass arcs, atmospheric glow,
 * and luminous blue spheres that continuously revolve along their orbital rings and light-trail arcs.
 */
export function OverviewAbstractBackdrop() {
  const uid = useId().replace(/:/g, '');
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const lightCanvasId = `${uid}-light-canvas`;
  const darkCanvasId = `${uid}-dark-canvas`;
  const glowRightId = `${uid}-glow-right`;
  const glowCyanId = `${uid}-glow-cyan`;
  const ringGradA = `${uid}-ring-a`;
  const ringGradB = `${uid}-ring-b`;
  const ringGradViolet = `${uid}-ring-violet`;
  const trailGrad = `${uid}-trail`;
  const glassArc = `${uid}-glass-arc`;
  const sphereGradA = `${uid}-sphere-a`;
  const sphereGradB = `${uid}-sphere-b`;
  const haloCyan = `${uid}-halo-cyan`;
  const haloBlue = `${uid}-halo-blue`;
  const haloIndigo = `${uid}-halo-indigo`;

  const orbitPathA = `${uid}-orbit-a`;
  const orbitPathInnerA = `${uid}-orbit-inner-a`;
  const orbitPathB = `${uid}-orbit-b`;
  const orbitPathCircleB = `${uid}-orbit-circle-b`;
  const orbitPathOuter = `${uid}-orbit-outer`;
  const trailPath1 = `${uid}-trail-path-1`;
  const trailPath2 = `${uid}-trail-path-2`;

  return (
    <div
      aria-hidden="true"
      data-overview-backdrop="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none [--ov-gold:#d97706] dark:[--ov-gold:#fbbf24]"
    >
      {/* Base Smooth Icy-White-to-Azure Light Mode Wash */}
      <div
        className="absolute inset-0 opacity-100 dark:opacity-0 transition-opacity duration-300"
        style={{
          background:
            'linear-gradient(108deg, #fafcff 0%, #f5f9ff 42%, #e6f1ff 74%, #d6e9ff 100%)',
        }}
      />

      {/* Base Deep Sapphire Dark Mode Wash */}
      <div
        className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-300"
        style={{
          background:
            'linear-gradient(108deg, #050918 0%, #071024 44%, #0a1838 76%, #0d224f 100%)',
        }}
      />

      {/* Ultra-Wide 16:9 Vector Art Composition (GPU-promoted to keep scroll silky smooth) */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        style={{ transform: 'translateZ(0)', willChange: 'transform' }}
        className="absolute inset-0 w-full h-full opacity-45 sm:opacity-65 lg:opacity-100 transition-opacity duration-300"
      >
        <defs>
          <radialGradient id={lightCanvasId} cx="76%" cy="46%" r="58%">
            <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.32" />
            <stop offset="48%" stopColor="#60a5fa" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#f8fafc" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={darkCanvasId} cx="76%" cy="46%" r="58%">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.34" />
            <stop offset="48%" stopColor="#0ea5e9" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#050918" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={glowRightId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.38" />
            <stop offset="52%" stopColor="#2563eb" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={glowCyanId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={ringGradA} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.12" />
            <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.68" />
            <stop offset="78%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.15" />
          </linearGradient>

          <linearGradient id={ringGradB} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#2563eb" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.08" />
          </linearGradient>

          <linearGradient id={ringGradViolet} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="52%" stopColor="var(--ov-gold)" stopOpacity="0.58" />
            <stop offset="100%" stopColor="var(--ov-gold)" stopOpacity="0.38" />
          </linearGradient>

          <linearGradient id={trailGrad} x1="15%" y1="80%" x2="95%" y2="20%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="72%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.18" />
          </linearGradient>

          <linearGradient id={glassArc} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.44" />
            <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.06" />
          </linearGradient>

          {/* Small luminous blue spheres with soft off-center specular glint */}
          <radialGradient id={sphereGradA} cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#f0f9ff" />
            <stop offset="28%" stopColor="#7dd3fc" />
            <stop offset="68%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>

          <radialGradient id={sphereGradB} cx="32%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="32%" stopColor="#bae6fd" />
            <stop offset="72%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0369a1" />
          </radialGradient>

          <radialGradient id={haloCyan} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.62" />
            <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={haloBlue} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.6" />
            <stop offset="45%" stopColor="#2563eb" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={haloIndigo} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--ov-gold)" stopOpacity="0.58" />
            <stop offset="45%" stopColor="var(--ov-gold)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--ov-gold)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft Layered Atmospheric Glows (Right Side) */}
        <circle cx="1180" cy="430" r="560" fill={`url(#${lightCanvasId})`} className="dark:hidden" />
        <circle cx="1320" cy="300" r="360" fill={`url(#${haloIndigo})`} className="opacity-45 dark:opacity-28" />
        <circle cx="1180" cy="430" r="560" fill={`url(#${darkCanvasId})`} className="hidden dark:block" />
        <ellipse cx="1210" cy="390" rx="380" ry="300" fill={`url(#${glowRightId})`} />
        <ellipse cx="1060" cy="540" rx="280" ry="220" fill={`url(#${glowCyanId})`} opacity="0.7" />

        {/* Sweeping Translucent Circular Forms & Glass-like Arcs (Right 55%) */}
        <circle
          cx="1210"
          cy="440"
          r="390"
          fill={`url(#${glassArc})`}
          opacity="0.45"
          className="dark:opacity-20"
        />
        <circle
          cx="1320"
          cy="340"
          r="270"
          fill={`url(#${glassArc})`}
          opacity="0.52"
          className="dark:opacity-22"
        />

        {/* Delicate Layered Orbital Rings with Continuously Revolving Luminous Spheres */}
        <g transform="translate(1170 435) rotate(-14)">
          <path
            id={orbitPathA}
            d="M -475 0 A 475 205 0 1 0 475 0 A 475 205 0 1 0 -475 0 Z"
            fill="none"
            stroke={`url(#${ringGradA})`}
            strokeWidth="2.2"
          />
          <ellipse
            cx="0"
            cy="0"
            rx="475"
            ry="205"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="12"
            opacity="0.09"
          />
          <path
            id={orbitPathInnerA}
            d="M -345 12 A 360 150 0 1 0 375 12 A 360 150 0 1 0 -345 12 Z"
            fill="none"
            stroke={`url(#${ringGradB})`}
            strokeWidth="1.5"
            opacity="0.82"
          />

          {/* Orbit A Sphere 1 (Clockwise) */}
          <g data-orbit-ball="orbit-a-1" transform={reduceMotion ? 'translate(415 -98)' : undefined}>
            {!reduceMotion && (
              <animateMotion dur="24s" begin="-4s" repeatCount="indefinite">
                <mpath href={`#${orbitPathA}`} />
              </animateMotion>
            )}
            <circle cx="0" cy="0" r="36" fill={`url(#${haloCyan})`} />
            <circle cx="0" cy="0" r="11" fill={`url(#${sphereGradA})`} />
          </g>

          {/* Orbit A Sphere 2 (Opposite Phase) */}
          <g data-orbit-ball="orbit-a-2" transform={reduceMotion ? 'translate(-355 135)' : undefined}>
            {!reduceMotion && (
              <animateMotion dur="24s" begin="-16s" repeatCount="indefinite">
                <mpath href={`#${orbitPathA}`} />
              </animateMotion>
            )}
            <circle cx="0" cy="0" r="26" fill={`url(#${haloBlue})`} />
            <circle cx="0" cy="0" r="7" fill={`url(#${sphereGradB})`} />
          </g>

          {/* Inner Orbit Sphere (Counter-Clockwise) */}
          <g data-orbit-ball="orbit-inner-a" transform={reduceMotion ? 'translate(-240 -95)' : undefined}>
            {!reduceMotion && (
              <animateMotion dur="19s" begin="-7s" keyPoints="1;0" keyTimes="0;1" calcMode="linear" repeatCount="indefinite">
                <mpath href={`#${orbitPathInnerA}`} />
              </animateMotion>
            )}
            <circle cx="0" cy="0" r="30" fill={`url(#${haloCyan})`} />
            <circle cx="0" cy="0" r="8.5" fill={`url(#${sphereGradB})`} />
          </g>
        </g>

        <g transform="translate(1220 460) rotate(22)">
          <path
            id={orbitPathB}
            d="M -420 0 A 420 180 0 1 0 420 0 A 420 180 0 1 0 -420 0 Z"
            fill="none"
            stroke={`url(#${ringGradB})`}
            strokeWidth="1.9"
            opacity="0.82"
          />
          <path
            id={orbitPathCircleB}
            d="M -310 -10 A 290 290 0 1 0 270 -10 A 290 290 0 1 0 -310 -10 Z"
            fill="none"
            stroke={`url(#${ringGradA})`}
            strokeWidth="1.35"
            opacity="0.48"
          />

          {/* Cross Orbit B Sphere */}
          <g data-orbit-ball="orbit-b-1" transform={reduceMotion ? 'translate(-225 148)' : undefined}>
            {!reduceMotion && (
              <animateMotion dur="28s" begin="-11s" repeatCount="indefinite">
                <mpath href={`#${orbitPathB}`} />
              </animateMotion>
            )}
            <circle cx="0" cy="0" r="34" fill={`url(#${haloBlue})`} />
            <circle cx="0" cy="0" r="9.5" fill={`url(#${sphereGradA})`} />
          </g>

          {/* Circular Ring Sphere (Counter-Clockwise) */}
          <g data-orbit-ball="orbit-circle-b" transform={reduceMotion ? 'translate(145 -245)' : undefined}>
            {!reduceMotion && (
              <animateMotion dur="21s" begin="-3s" keyPoints="1;0" keyTimes="0;1" calcMode="linear" repeatCount="indefinite">
                <mpath href={`#${orbitPathCircleB}`} />
              </animateMotion>
            )}
            <circle cx="0" cy="0" r="28" fill={`url(#${haloCyan})`} />
            <circle cx="0" cy="0" r="7" fill={`url(#${sphereGradB})`} />
          </g>
        </g>

        {/* Outer Cosmic Indigo-Cyan Accent Orbit */}
        <g transform="translate(1195 445) rotate(-5)">
          <path
            id={orbitPathOuter}
            d="M -560 0 A 560 250 0 1 0 560 0 A 560 250 0 1 0 -560 0 Z"
            fill="none"
            stroke={`url(#${ringGradViolet})`}
            strokeWidth="1.3"
            strokeDasharray="8 10"
            opacity="0.58"
          />
          <g data-orbit-ball="orbit-outer" transform={reduceMotion ? 'translate(410 165)' : undefined}>
            {!reduceMotion && (
              <animateMotion dur="34s" begin="-9s" repeatCount="indefinite">
                <mpath href={`#${orbitPathOuter}`} />
              </animateMotion>
            )}
            <circle cx="0" cy="0" r="28" fill={`url(#${haloIndigo})`} />
            <circle cx="0" cy="0" r="7.5" fill={`url(#${sphereGradA})`} />
          </g>
        </g>

        {/* Sweeping Curved Light Trails + Gliding Photon Spheres */}
        <path
          d="M 690 780 C 920 670, 1080 390, 1590 210"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="16"
          opacity="0.09"
        />
        <path
          id={trailPath1}
          d="M 690 780 C 920 670, 1080 390, 1590 210"
          fill="none"
          stroke={`url(#${trailGrad})`}
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        <path
          id={trailPath2}
          d="M 780 120 C 1020 210, 1260 470, 1580 710"
          fill="none"
          stroke={`url(#${trailGrad})`}
          strokeWidth="1.6"
          opacity="0.72"
          strokeLinecap="round"
        />

        {/* Sphere Gliding Along Primary Curved Trail 1 */}
        <g data-orbit-ball="trail-1" transform={reduceMotion ? 'translate(1152 390)' : undefined}>
          {!reduceMotion && (
            <>
              <animateMotion dur="11s" begin="-2s" repeatCount="indefinite">
                <mpath href={`#${trailPath1}`} />
              </animateMotion>
              <animate
                attributeName="opacity"
                values="0;1;1;0"
                keyTimes="0;0.14;0.86;1"
                dur="11s"
                begin="-2s"
                repeatCount="indefinite"
              />
            </>
          )}
          <circle cx="0" cy="0" r="32" fill={`url(#${haloCyan})`} />
          <circle cx="0" cy="0" r="8" fill={`url(#${sphereGradB})`} />
        </g>

        {/* Sphere Gliding Along Secondary Curved Trail 2 */}
        <g data-orbit-ball="trail-2" transform={reduceMotion ? 'translate(1285 455)' : undefined}>
          {!reduceMotion && (
            <>
              <animateMotion dur="13s" begin="-5s" repeatCount="indefinite">
                <mpath href={`#${trailPath2}`} />
              </animateMotion>
              <animate
                attributeName="opacity"
                values="0;1;1;0"
                keyTimes="0;0.14;0.86;1"
                dur="13s"
                begin="-5s"
                repeatCount="indefinite"
              />
            </>
          )}
          <circle cx="0" cy="0" r="26" fill={`url(#${haloBlue})`} />
          <circle cx="0" cy="0" r="6.5" fill={`url(#${sphereGradA})`} />
        </g>
      </svg>
    </div>
  );
}
