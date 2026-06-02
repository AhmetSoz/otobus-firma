import Link from 'next/link';
import { Bus } from 'lucide-react';

/** Tipografik marka + sade otobüs marka-işareti (geçici marka: ANADOLU SEYAHAT). */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 group" aria-label="Anadolu Seyahat ana sayfa">
      <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-brand-700 flex items-center justify-center text-white shadow-soft transition-transform group-hover:scale-105">
        <Bus className="w-5 h-5" strokeWidth={2.2} />
      </span>
      <span
        className={`text-xl font-extrabold font-display tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}
      >
        ANADOLU<span className={light ? 'text-brand-300' : 'text-brand-600'}>SEYAHAT</span>
      </span>
    </Link>
  );
}
