import Link from 'next/link';
import { Bus } from 'lucide-react';

/** Anadolu mirasına uygun Selçuklu Yıldızı tasarımlı marka ve logo bileşeni. */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3 group" aria-label="Otobüs Seyahat ana sayfa">
      {/* Selçuklu Yıldızı şeklinde logo ikonu */}
      <span className="relative w-10 h-10 flex items-center justify-center transition-transform duration-300 group-hover:scale-105 group-hover:rotate-12">
        {/* Yıldızın birinci karesi */}
        <div 
          className={`absolute inset-0 bg-gradient-to-br ${
            light ? 'from-amber-400 to-kiremit-600' : 'from-kiremit-500 to-kiremit-700'
          } rounded-lg shadow-sm`} 
          style={{ transform: 'scale(0.85)' }} 
        />
        {/* Yıldızın ikinci karesi (45 derece döndürülmüş) */}
        <div 
          className={`absolute inset-0 bg-gradient-to-br ${
            light ? 'from-amber-400 to-kiremit-600' : 'from-kiremit-500 to-kiremit-700'
          } rounded-lg`} 
          style={{ transform: 'scale(0.85) rotate(45deg)' }} 
        />
        {/* Ortadaki otobüs sembolü */}
        <Bus className="relative w-5 h-5 text-white z-10" strokeWidth={2.2} />
      </span>
      <span
        className={`text-xl font-black font-display tracking-tight ${light ? 'text-white' : 'text-slate-800'}`}
      >
        OTOBÜS<span className={light ? 'text-amber-400' : 'text-kiremit-600 font-bold'}>SEYAHAT</span>
      </span>
    </Link>
  );
}

