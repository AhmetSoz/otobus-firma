import * as React from 'react';

/**
 * Zarif bölüm ayracı — ince degrade çizgiler ve ortada Selçuk motifi.
 * PNG arka plan kullanmaz, tamamen CSS tabanlıdır.
 * Tekrarlayan bar/çubuk deseni yerine, kesintisiz zarif bir ayraç sağlar.
 */
export function KilimDivider({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative flex items-center justify-center w-full py-6 ${className}`}
      aria-hidden="true"
    >
      {/* Sol çizgi — ince degrade */}
      <span className="flex-grow h-px max-w-[200px] bg-gradient-to-r from-transparent via-kiremit-300/40 to-kiremit-400/60" />
      
      {/* Merkez motif — üç küçük baklava */}
      <span className="flex items-center gap-2 px-4">
        <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 text-kiremit-300" fill="currentColor" aria-hidden="true">
          <path d="M6 0 L12 6 L6 12 L0 6 Z" />
        </svg>
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-kiremit-500" fill="currentColor" aria-hidden="true">
          <path d="M8 0 L16 8 L8 16 L0 8 Z" />
        </svg>
        <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 text-kiremit-300" fill="currentColor" aria-hidden="true">
          <path d="M6 0 L12 6 L6 12 L0 6 Z" />
        </svg>
      </span>
      
      {/* Sağ çizgi — ince degrade */}
      <span className="flex-grow h-px max-w-[200px] bg-gradient-to-l from-transparent via-kiremit-300/40 to-kiremit-400/60" />
    </div>
  );
}
