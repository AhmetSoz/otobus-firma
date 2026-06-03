/** İnce, ölçülü Anadolu kilim motifi ayracı (terracotta & altın & lacivert). Dekoratiftir. */
export function KilimDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full h-6 ${className}`} aria-hidden="true">
      <svg width="100%" height="100%" className="block">
        <defs>
          <pattern id="kilim-divider" width="60" height="24" patternUnits="userSpaceOnUse">
            {/* Arka plan hafif sıcak krem rengi */}
            <rect width="60" height="24" fill="#fafaf9" />
            
            {/* Üst ve alt ince kiremit sınır çizgileri */}
            <line x1="0" y1="2" x2="60" y2="2" stroke="#c2410c" strokeWidth="1.5" />
            <line x1="0" y1="22" x2="60" y2="22" stroke="#c2410c" strokeWidth="1.5" />
            
            {/* Altın sarısı tırtıklı mini sınır çizgileri */}
            <path d="M0 2 L5 6 L10 2 L15 6 L20 2 L25 6 L30 2 L35 6 L40 2 L45 6 L50 2 L55 6 L60 2" fill="none" stroke="#d97706" strokeWidth="1" opacity="0.6" />
            <path d="M0 22 L5 18 L10 22 L15 18 L20 22 L25 18 L30 22 L35 18 L40 22 L45 18 L50 22 L55 18 L60 22" fill="none" stroke="#d97706" strokeWidth="1" opacity="0.6" />

            {/* Orta kısım kilim baklava motifleri */}
            {/* Motif 1: Kiremit ve Altın Baklava (Merkez x=15, y=12) */}
            <path d="M5 12 L15 5 L25 12 L15 19 Z" fill="#c2410c" opacity="0.9" />
            <path d="M9 12 L15 8 L21 12 L15 16 Z" fill="#d97706" />
            <circle cx="15" cy="12" r="1.5" fill="#0f172a" />
            
            {/* Motif 2: Marka Mavisi/Lacivert ve Kiremit Baklava (Merkez x=45, y=12) */}
            <path d="M35 12 L45 5 L55 12 L45 19 Z" fill="#0B5FFF" opacity="0.85" />
            <path d="M39 12 L45 8 L51 12 L45 16 Z" fill="#c2410c" />
            <circle cx="45" cy="12" r="1.5" fill="#ffffff" />
            
            {/* Bağlantı noktalarındaki küçük yan süslemeler */}
            <path d="M0 12 L4 9 L4 15 Z" fill="#d97706" opacity="0.7" />
            <path d="M30 12 L26 9 L26 15 Z" fill="#d97706" opacity="0.7" />
            <path d="M30 12 L34 9 L34 15 Z" fill="#d97706" opacity="0.7" />
            <path d="M60 12 L56 9 L56 15 Z" fill="#d97706" opacity="0.7" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#kilim-divider)" />
      </svg>
    </div>
  );
}

