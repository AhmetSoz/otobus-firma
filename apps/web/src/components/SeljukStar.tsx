import * as React from 'react';

/**
 * Selçuklu 8 köşeli yıldız motifi — saf SVG, temiz geometri.
 * currentColor kullanır, dış bileşenden renk alır.
 */
export function SeljukStar({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      className={`${className} select-none flex-shrink-0`}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Dış 8 köşeli yıldız — iki döndürülmüş kare */}
      <path
        d="M50 5 L73.3 26.7 L95 50 L73.3 73.3 L50 95 L26.7 73.3 L5 50 L26.7 26.7 Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="none"
        opacity="0.85"
      />
      {/* İç sekizgen */}
      <path
        d="M50 18 L68.5 31.5 L82 50 L68.5 68.5 L50 82 L31.5 68.5 L18 50 L31.5 31.5 Z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
        opacity="0.5"
      />
      {/* Merkez daire */}
      <circle cx="50" cy="50" r="8" fill="currentColor" opacity="0.7" />
      {/* Merkez iç nokta */}
      <circle cx="50" cy="50" r="3" fill="currentColor" opacity="0.3" />
    </svg>
  );
}
