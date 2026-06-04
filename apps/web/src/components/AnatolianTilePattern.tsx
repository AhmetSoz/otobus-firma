import * as React from 'react';

/**
 * Çok hafif, zarif geometrik arka plan deseni — tamamen SVG tabanlı.
 * Selçuklu 8 köşeli yıldız motifi ve ince örgü çizgileriyle zenginleştirilmiştir.
 */
export function AnatolianTilePattern({ opacity = 0.035, color = '#78350f' }: { opacity?: number; color?: string }) {
  // İnline SVG pattern — PNG yüklemek yerine tarayıcıda doğrudan çizer
  const svgPattern = React.useMemo(() => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60">
      <!-- Bağlantı kılavuz çizgileri (geometrik kafes) -->
      <line x1="0" y1="0" x2="60" y2="60" stroke="${color}" stroke-width="0.25" opacity="0.15" />
      <line x1="60" y1="0" x2="0" y2="60" stroke="${color}" stroke-width="0.25" opacity="0.15" />
      <line x1="30" y1="0" x2="30" y2="60" stroke="${color}" stroke-width="0.25" opacity="0.15" />
      <line x1="0" y1="30" x2="60" y2="30" stroke="${color}" stroke-width="0.25" opacity="0.15" />
      
      <!-- Merkez Yıldız (30,30) -->
      <rect x="24" y="24" width="12" height="12" fill="none" stroke="${color}" stroke-width="0.45" opacity="0.35" />
      <polygon points="30,21.5 38.5,30 30,38.5 21.5,30" fill="none" stroke="${color}" stroke-width="0.45" opacity="0.35" />
      
      <!-- Köşelerdeki çeyrek yıldızlar (0,0), (60,0), (0,60), (60,60) -->
      <path d="M0,6 L6,6 L6,0" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      <polygon points="0,8.5 8.5,0 0,0" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      
      <path d="M54,0 L54,6 L60,6" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      <polygon points="51.5,0 60,8.5 60,0" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      
      <path d="M0,54 L6,54 L6,60" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      <polygon points="0,51.5 8.5,60 0,60" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      
      <path d="M54,60 L54,54 L60,54" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      <polygon points="51.5,60 60,51.5 60,60" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      
      <!-- Kenar ortalarındaki yarım yıldızlar -->
      <rect x="24" y="0" width="12" height="6" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      <polygon points="21.5,0 30,8.5 38.5,0" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      
      <rect x="24" y="54" width="12" height="6" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      <polygon points="21.5,60 30,51.5 38.5,60" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      
      <rect x="0" y="24" width="6" height="12" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      <polygon points="0,21.5 8.5,30 0,38.5" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      
      <rect x="54" y="24" width="6" height="12" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />
      <polygon points="60,21.5 51.5,30 60,38.5" fill="none" stroke="${color}" stroke-width="0.4" opacity="0.25" />

      <!-- Küçük dolgu halkaları/noktaları -->
      <circle cx="15" cy="15" r="1.2" fill="${color}" opacity="0.2" />
      <circle cx="45" cy="15" r="1.2" fill="${color}" opacity="0.2" />
      <circle cx="15" cy="45" r="1.2" fill="${color}" opacity="0.2" />
      <circle cx="45" cy="45" r="1.2" fill="${color}" opacity="0.2" />
    </svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }, [color]);

  return (
    <div
      className="absolute inset-0 w-full h-full pointer-events-none bg-repeat"
      style={{
        backgroundImage: `url("${svgPattern}")`,
        backgroundSize: '60px 60px',
        opacity,
      }}
      aria-hidden="true"
    />
  );
}
