import { useState } from 'react';
import { withBasePath } from '../utils/basePath';

interface ResilientImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export function ResilientImage({ src, alt, fallbackTitle, className = '' }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-900 text-slate-300 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="font-mono text-xs text-blue-400 mb-1">RVITians Architecture</div>
        <div className="text-sm font-semibold text-white max-w-xs">{fallbackTitle}</div>
      </div>
    );
  }

  return (
    <img
      src={withBasePath(src)}
      alt={alt}
      loading="eager"
      decoding="sync"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
