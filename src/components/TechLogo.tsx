import { withBasePath } from '../utils/basePath';

export function RVLogoMark({ className = 'w-11 h-8' }: { className?: string }) {
  return (
    <span
      className={`relative inline-block overflow-hidden rounded-lg bg-[#050C1E] ring-1 ring-slate-900/15 dark:ring-blue-400/30 shadow-xs shrink-0 ${className}`}
      aria-hidden="true"
    >
      <img
        src={withBasePath('/assets/aistudio/image_b7073dc0.png')}
        alt=""
        className="absolute max-w-none pointer-events-none select-none"
        style={{
          width: '335%',
          height: 'auto',
          left: '-26%',
          top: '-74%',
        }}
      />
    </span>
  );
}

export function RVWordmark({
  className = 'h-7 sm:h-8 px-1.5 sm:px-2',
  imgClassName = 'h-[18px] sm:h-[22px]',
}: {
  className?: string;
  imgClassName?: string;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden rounded-lg bg-[#050C1E] ring-1 ring-slate-900/15 dark:ring-blue-400/30 shadow-xs shrink-0 ${className}`}
    >
      <img
        src={withBasePath('/assets/aistudio/image_b5101d3d.png')}
        alt="RVITians"
        className={`w-auto object-contain pointer-events-none select-none ${imgClassName}`}
      />
    </span>
  );
}

export function TechLogo({ id, className = 'w-7 h-7' }: { id: string; className?: string }) {
  switch (id) {
    case 'java':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Blue coffee cup & saucer waves */}
          <path
            fill="#4E9BCD"
            d="M8.85 16.55c-2.55.58 1.55 1.78 4.95.98.52-.12.92-.3 1.12-.5-1.58.32-4.58.42-6.07-.48zm6.7-2.08c-3.08.6 1.88 1.58 5.18.68-1.38.2-3.88.2-5.18-.68zm-2.75 4.88c-2.78.78 1.68 1.78 5.38.78-1.48.2-4.08.2-5.38-.78zm8.55 3.68c-.68.58-1.48.88-2.18 1.08 2.88-.4 4.08-1.88 3.08-2.78-.58-.5-1.78-.4-1.78-.4s.68-.3 1.48.1c.78.4.4 1.38-.6 2zm-7.45-5.98c-3.88.98 2.28 1.98 6.38.78-1.78.2-4.78.1-6.38-.78zM18 19.6c-4.08.88-9.18.78-12.18.1-.58-.2-.2-.58.5-.58 1.08-.1 2.48.1 2.48.1-.78-.5-4.88.3-2.08.88 4.48 1.08 11.88.5 13.68-.68 0 0-.68.38-2.4.18z"
          />
          {/* Orange/Red rising steam */}
          <path
            fill="#F89820"
            d="M14.55 9.25c1.18 1.38-.3 2.68-.3 2.68s2.98-1.48 1.58-3.48c-1.28-1.78-2.28-2.68 3.08-5.75 0 0-8.35 2.08-4.36 6.55zm-2.35 2.35c0 0-3.45 1.05-1.22 2.42 1.25.75 3.78.65 5.45-.25-1.78.15-3.98-.1-4.23-2.17z"
          />
        </svg>
      );

    case 'python':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Official Python Blue top snake */}
          <path
            fill="#3776AB"
            d="M11.9 2C7.8 2 8.1 3.8 8.1 3.8v2h3.9v.7H6.5S3 6.1 3 10.2s3.1 3.9 3.1 3.9h1.8v-2.1s-.1-2.2 2.2-2.2h4c1.9 0 1.9-1.8 1.9-1.8V4.2S16.3 2 11.9 2zm-2 1.45a.9.9 0 110 1.8.9.9 0 010-1.8z"
          />
          {/* Official Python Yellow bottom snake */}
          <path
            fill="#FFD43B"
            d="M12.1 22c4.1 0 3.8-1.8 3.8-1.8v-2H12v-.7h5.5S21 17.9 21 13.8s-3.1-3.9-3.1-3.9h-1.8V12s.1 2.2-2.2 2.2h-4c-1.9 0-1.9 1.8-1.9 1.8v3.8S7.7 22 12.1 22zm2-1.45a.9.9 0 110-1.8.9.9 0 010 1.8z"
          />
        </svg>
      );

    case 'r':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Official R metallic grey oval */}
          <path
            fill="#A6AAAC"
            d="M11.1 4.6C5.8 4.6 1.6 7.5 1.6 11.1s4.2 6.5 9.5 6.5 9.5-2.9 9.5-6.5-4.2-6.5-9.5-6.5zm1.3 2.2c3.7 0 6.6 2 6.6 4.4s-2.9 4.4-6.6 4.4-6.6-2-6.6-4.4 2.9-4.4 6.6-4.4z"
          />
          {/* Official R blue letterform */}
          <path
            fill="#276DC3"
            d="M10.8 7.8h4.9c2.2 0 3.6 1.1 3.6 2.9 0 1.4-.8 2.4-2.2 2.8l2.8 4.8h-3.1l-2.3-4.3h-1.1v4.3h-2.6V7.8zm2.6 2.1v2.5h1.7c.9 0 1.4-.4 1.4-1.2 0-.8-.5-1.3-1.4-1.3h-1.7z"
          />
        </svg>
      );

    case 'pandas':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4.5" y="3.5" width="2.6" height="17" rx="0.7" fill="#130754" className="dark:fill-indigo-300" />
          <rect x="9" y="4" width="2.6" height="5.2" rx="0.6" fill="#130754" className="dark:fill-indigo-300" />
          <rect x="9" y="10.5" width="2.6" height="2.8" rx="0.5" fill="#FFCA00" />
          <rect x="9" y="14.6" width="2.6" height="5.2" rx="0.6" fill="#130754" className="dark:fill-indigo-300" />
          <rect x="13.4" y="4.2" width="2.6" height="5.2" rx="0.6" fill="#130754" className="dark:fill-indigo-300" />
          <rect x="13.4" y="10.7" width="2.6" height="2.8" rx="0.5" fill="#E70488" />
          <rect x="13.4" y="14.8" width="2.6" height="5.2" rx="0.6" fill="#130754" className="dark:fill-indigo-300" />
          <rect x="17.8" y="3.5" width="2.6" height="17" rx="0.7" fill="#130754" className="dark:fill-indigo-300" />
        </svg>
      );

    case 'spark':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Official Apache Spark Orange Starburst */}
          <path
            fill="#E25A1C"
            d="M13.6 2.4l1.9 5.3 5.6.5-4.3 3.7 1.3 5.5-4.8-3-4.9 2.9 1.4-5.5-4.3-3.6 5.6-.5 2.5-5.3z"
          />
          <path
            fill="#F7941E"
            d="M13.6 5.7l1.1 3.2 3.4.3-2.6 2.2.8 3.3-2.9-1.8-3 1.7.8-3.3-2.6-2.2 3.4-.3 1.6-3.1z"
          />
        </svg>
      );

    case 'javascript':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="2.2" fill="#F7DF1E" />
          <path
            fill="#000000"
            d="M13.25 17.65c.42.68.96 1.18 1.92 1.18.8 0 1.32-.4 1.32-.95 0-.66-.53-.9-1.42-1.29l-.49-.21c-1.41-.6-2.35-1.35-2.35-2.94 0-1.46 1.12-2.58 2.86-2.58 1.24 0 2.13.43 2.77 1.56l-1.52.97c-.33-.6-.7-.84-1.25-.84-.57 0-.93.36-.93.84 0 .59.36.83 1.2 1.19l.49.21c1.66.71 2.6 1.44 2.6 3.07 0 1.76-1.38 2.72-3.23 2.72-1.81 0-2.98-.86-3.55-1.99l1.58-.94zm-6.48.16c.31.55.59 1.01 1.26 1.01.64 0 1.05-.25 1.05-1.23v-6.64h1.96v6.69c0 2.03-1.19 2.96-2.92 2.96-1.56 0-2.47-.81-2.93-1.78l1.58-1.01z"
          />
        </svg>
      );

    case 'typescript':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="2.2" fill="#3178C6" />
          <path
            fill="#FFFFFF"
            d="M13.9 17.55c.46.72 1.08 1.25 2.12 1.25.88 0 1.44-.42 1.44-1 0-.7-.56-.95-1.54-1.36l-.53-.23c-1.53-.65-2.55-1.46-2.55-3.17 0-1.58 1.2-2.78 3.1-2.78 1.34 0 2.31.47 3 1.68l-1.64 1.05c-.36-.65-.75-.9-1.36-.9-.62 0-1.01.39-1.01.9 0 .63.39.89 1.3 1.28l.53.23c1.8.77 2.81 1.55 2.81 3.31 0 1.9-1.5 2.94-3.5 2.94-1.96 0-3.22-.93-3.84-2.15l1.67-.95zM6.1 12.66H3.8v-1.68h6.55v1.68H8.06v7.64H6.1v-7.64z"
          />
        </svg>
      );

    case 'php':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <ellipse cx="12" cy="12" rx="10.4" ry="5.8" fill="#777BB4" />
          <path
            fill="#FFFFFF"
            d="M5.8 14.4l.95-4.7h2.1c1.05 0 1.68.52 1.48 1.58-.22 1.15-.95 1.68-2.1 1.68h-.95l-.32 1.44H5.8zm1.58-2.42h.74c.52 0 .84-.22.95-.74.1-.42-.1-.74-.63-.74h-.74l-.32 1.48zm3.68 2.42l1.05-5.35h1.16l-.32 1.68h1.05c.84 0 1.26.42 1.05 1.26l-.52 2.41h-1.16l.42-2.2c.1-.32 0-.52-.42-.52h-.74l-.42 2.72h-1.15zm4.42 1.15l1.05-5.85h2.1c1.05 0 1.68.52 1.48 1.58-.22 1.15-.95 1.68-2.1 1.68h-.95l-.42 2.59h-1.16zm1.68-3.57h.74c.52 0 .84-.22.95-.74.1-.42-.1-.74-.63-.74h-.74l-.32 1.48z"
          />
        </svg>
      );

    case 'react':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#00D8FF" strokeWidth="1.65" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="#00D8FF" stroke="none" />
          <ellipse cx="12" cy="12" rx="9.8" ry="3.9" />
          <ellipse cx="12" cy="12" rx="9.8" ry="3.9" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.8" ry="3.9" transform="rotate(120 12 12)" />
        </svg>
      );

    case 'nodejs':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#5FA04E"
            d="M11.35 2.25a1.3 1.3 0 011.3 0l7.6 4.4c.4.23.65.66.65 1.12v8.78c0 .46-.25.89-.65 1.12l-7.6 4.4a1.3 1.3 0 01-1.3 0l-7.6-4.4a1.3 1.3 0 01-.65-1.12V7.77c0-.46.25-.89.65-1.12l7.6-4.4z"
          />
          <path
            fill="#339933"
            d="M12 2.06v19.88c.22 0 .44-.06.65-.18l7.6-4.4c.4-.23.65-.66.65-1.12V7.77c0-.46-.25-.89-.65-1.12l-7.6-4.4a1.3 1.3 0 00-.65-.19z"
          />
          <path
            fill="#FFFFFF"
            d="M10.4 8.2h1.5v5.3c0 1.6-.95 2.4-2.45 2.4-1.1 0-1.9-.45-2.3-1.25l1.25-.75c.22.42.52.68 1.02.68.62 0 .98-.32.98-1.08V8.2zm4.85 7.7c-1.35 0-2.32-.62-2.78-1.62l1.28-.74c.34.62.82.98 1.52.98.68 0 1.12-.32 1.12-.8 0-.55-.45-.75-1.35-1.12l-.45-.19c-1.18-.5-1.95-1.12-1.95-2.38 0-1.22.95-2.12 2.42-2.12 1.08 0 1.88.38 2.42 1.32l-1.25.8c-.28-.5-.62-.72-1.15-.72-.52 0-.85.3-.85.72 0 .5.32.7 1.1 1.02l.45.19c1.38.58 2.15 1.18 2.15 2.52 0 1.45-1.15 2.24-2.68 2.24z"
          />
        </svg>
      );

    case 'springboot':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#6DB33F"
            d="M11.35 2.25a1.3 1.3 0 011.3 0l7.6 4.4c.4.23.65.66.65 1.12v8.78c0 .46-.25.89-.65 1.12l-7.6 4.4a1.3 1.3 0 01-1.3 0l-7.6-4.4a1.3 1.3 0 01-.65-1.12V7.77c0-.46.25-.89.65-1.12l7.6-4.4z"
          />
          <path
            fill="#FFFFFF"
            d="M16.5 15.4c-2 1.7-6.1 1.6-8.3.55 0 0 3.5-.28 5.2-1.7 1.4-1.2 2.3-3.1 2.5-5.4-.85 2.2-2.75 4-5.5 4.75-2.2.58-4 .1-4 .1-.58-.28-.48-.85.2-1.42 1.7-1.42 4.55-1.52 6.85-3.22 1.22-.95 2.08-2.48 2.38-3.42.65 2.08 2.75 7.4.67 9.76z"
          />
        </svg>
      );

    case 'mysql':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Official MySQL Dolphin in Teal & Orange */}
          <path
            fill="#00758F"
            d="M19.8 18.6c-1.85-1.22-3.38-2.75-4.1-4.8-.52-1.52-.3-3.15.3-4.6-1.75.3-3.28 1.22-4.3 2.65-1.42-2.85-3.88-5.9-6.75-7.02.2 2.45 1.22 4.9 2.85 6.82-1.22.4-2.35 1.12-3.05 2.15 1.52-.2 3.05.1 4.28.92 1.62 1.02 2.95 2.65 4.48 3.88 1.92 1.52 4.18 1.42 6.29 0z"
          />
          <path
            fill="#F29111"
            d="M16.1 9.2c.65-1.1 1.75-1.85 3.1-2.1-.95 1.15-1.42 2.55-1.25 4.05-.68-.55-1.32-1.22-1.85-1.95z"
          />
        </svg>
      );

    case 'postgresql':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Official PostgreSQL Slonik Blue Elephant */}
          <path
            fill="#336791"
            d="M17.3 4.1c-1.55-.82-3.58-.72-5.1.1-1.62-.72-3.78-.62-5.1.6-1.75 1.55-2.15 4.3-1.22 6.95.6 1.75 1.85 3.28 3.18 3.78.3 1.85 1.12 3.68 2.55 3.68 1.22 0 1.85-1.12 2.05-2.65.92-.1 1.85-.5 2.55-1.22 1.85-1.62 2.85-4.8 2.45-7.65-.2-1.62-1.02-2.88-1.36-3.59z"
          />
          <circle cx="9.6" cy="8.7" r="1.05" fill="#FFFFFF" />
          <circle cx="14.8" cy="8.7" r="1.05" fill="#FFFFFF" />
          <path
            d="M12.2 9.5v5.6c0 1.1-.45 1.8-1.1 1.8"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'mongodb':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          {/* Left half of MongoDB leaf */}
          <path
            fill="#4DB33D"
            d="M12 2.1c-.62 1.22-4.8 4.48-4.8 9.95 0 4.48 2.85 7.32 4.28 8.35L12 22V2.1z"
          />
          {/* Right half of MongoDB leaf */}
          <path
            fill="#3FA037"
            d="M12 2.1V22l.52-1.6c1.42-1.03 4.28-3.87 4.28-8.35 0-5.47-4.18-8.73-4.8-9.95z"
          />
          {/* Center stem */}
          <path fill="#C2BFBF" d="M11.65 18.8h.7v3.3h-.7z" />
        </svg>
      );

    case 'firebase':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#FFA000"
            d="M5.1 18.3L7.65 3.7c.1-.52.8-.62 1.02-.2l2.45 4.6.92-1.75c.2-.4.8-.4 1.02 0L18.9 18.3H5.1z"
          />
          <path
            fill="#F57C00"
            d="M12.3 10.6L8.75 7.45 5.1 18.3l6.9 3.85 6.9-3.85-3.85-7.7-2.75 2.5z"
          />
          <path
            fill="#FFCA28"
            d="M18.9 18.3L16.2 6.85c-.15-.55-.85-.65-1.15-.15L5.1 18.3l6.9 3.85 6.9-3.85z"
          />
        </svg>
      );

    case 'supabase':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#249361"
            d="M13.35 2.4L4.4 13.6h6.8l-.6 8 8.95-11.2h-6.8l.6-8z"
          />
          <path
            fill="#3ECF8E"
            d="M13.35 2.4L4.4 13.6h6.8l.55-11.2h1.6zm-2.75 19.2l8.95-11.2h-6.8l-2.15 11.2z"
          />
        </svg>
      );

    case 'aws':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <text
            x="12"
            y="12.8"
            textAnchor="middle"
            fontSize="8.6"
            fontWeight="900"
            fontFamily="sans-serif"
            fill="#252F3E"
            className="dark:fill-white"
          >
            aws
          </text>
          <path
            d="M4.8 15.8c3.9 2.55 10.5 2.55 14.4 0M16.9 14.9l2.6.55-.75 2.4"
            fill="none"
            stroke="#FF9900"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'azure':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#0072C6" d="M9.5 3.4L3 18.9h4.75l4.75-11.5-3-4z" />
          <path fill="#0089D6" d="M12.5 7.4l2.6 6.95-3.9 4.55H21L14.3 3.4H9.5l3 4z" />
          <path fill="#3CCBF4" d="M11.2 18.9h9.8l-5.9-7.35-3.9 7.35z" />
        </svg>
      );

    case 'docker':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#2496ED"
            d="M13 5.8h2.1v2.1H13V5.8zm-2.6 0h2.1v2.1h-2.1V5.8zM7.8 8.4h2.1v2.1H7.8V8.4zm2.6 0h2.1v2.1h-2.1V8.4zm2.6 0h2.1v2.1H13V8.4zm2.6 0h2.1v2.1h-2.1V8.4zM5.2 11h2.1v2.1H5.2V11zm2.6 0h2.1v2.1H7.8V11zm2.6 0h2.1v2.1h-2.1V11zm2.6 0h2.1v2.1H13V11zm2.6 0h2.1v2.1h-2.1V11zm5.6 1.2c-.5-.3-1.6-.4-2.4-.2-.2-1.1-.9-2-1.8-2.6l-.4-.3-.3.4c-.4.6-.5 1.6-.1 2.4-.4.2-1.1.4-2.1.4H2.7c-.3 1.9.2 4.3 1.8 5.9 1.5 1.5 3.8 2.2 6.8 2.2 6.4 0 11.1-2.9 13.3-8.2.9.1 1.8 0 2.3-.8l.2-.4-.4-.2z"
          />
        </svg>
      );

    case 'github':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#181717"
            className="dark:fill-white"
            d="M12 2.2a10 10 0 00-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.58 9.58 0 015 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .26.18.58.69.48A10 10 0 0012 2.2z"
          />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
  }
}
