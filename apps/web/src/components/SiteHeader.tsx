import Link from 'next/link';
import { Button } from '@otobus/ui';
import { Logo } from './Logo';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Logo />
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
          <Link href="/" className="hover:text-brand-600 transition-colors">
            Sefer Ara
          </Link>
          <Link href="/bilet-sorgula" className="hover:text-brand-600 transition-colors">
            Bilet Sorgula
          </Link>
        </nav>
        <div className="flex items-center gap-2.5">
          <Link href="/biletlerim">
            <Button variant="outline" className="text-xs py-2 px-4 rounded-xl">
              Giriş Yap
            </Button>
          </Link>
          <Link href="/biletlerim" className="hidden sm:inline-block">
            <Button className="text-xs py-2 px-4 rounded-xl">Üye Ol</Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
