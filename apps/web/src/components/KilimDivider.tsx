/** İnce, ölçülü Anadolu kilim motifi ayracı (terracotta). Dekoratiftir. */
export function KilimDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full h-2.5 ${className}`} aria-hidden="true">
      <svg width="100%" height="100%" preserveAspectRatio="none" className="block">
        <defs>
          <pattern id="kilim-divider" width="40" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 5 L10 0 L20 5 L10 10 Z" fill="none" stroke="#c2410c" strokeWidth="1.2" />
            <path d="M20 5 L30 0 L40 5 L30 10 Z" fill="#c2410c" opacity="0.3" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#kilim-divider)" />
      </svg>
    </div>
  );
}
