'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@otobus/ui';
import { Phone, Mail, User, ShieldCheck, Menu, X } from 'lucide-react';
import { Logo } from './Logo';
import { motion, AnimatePresence } from 'framer-motion';

const navLinks = [
  { href: '/', label: 'Sefer Ara', id: 'sefer-ara' },
  { href: '/#populer-hatlar', label: 'Popüler Hatlar', id: 'populer-hatlar' },
  { href: '/bilet-sorgula', label: 'Bilet Sorgula', id: 'bilet-sorgula' },
  { href: '/#hakkimizda', label: 'Hakkımızda', id: 'hakkimizda' },
  { href: '/#iletisim', label: 'İletişim', id: 'iletisim' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [activeSection, setActiveSection] = React.useState('');
  const [scrolled, setScrolled] = React.useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  // Scrollspy & Scroll state detection
  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      if (pathname === '/') {
        if (window.scrollY < 250) {
          setActiveSection('sefer-ara');
          return;
        }

        const sections = ['populer-hatlar', 'hakkimizda', 'iletisim'];
        let currentSection = 'sefer-ara';

        for (const id of sections) {
          const el = document.getElementById(id);
          if (el) {
            const rect = el.getBoundingClientRect();
            // If section top is above middle of viewport, consider it active
            if (rect.top <= window.innerHeight * 0.4) {
              currentSection = id;
            }
          }
        }
        setActiveSection(currentSection);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Run once on mount to get initial states
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, [pathname]);

  const getIsActive = (href: string) => {
    if (pathname === '/') {
      if (href === '/') return activeSection === 'sefer-ara' || activeSection === '';
      if (href.startsWith('/#')) {
        const hash = href.split('#')[1];
        return activeSection === hash;
      }
      return false;
    } else {
      if (href.startsWith('/#')) return false;
      return pathname === href;
    }
  };

  return (
    <>
      {/* Üst bilgi şeridi - Geleneksel kiremit tonu ve altın sarısı aksanlar */}
      <div className="bg-gradient-to-r from-[#501a0a] via-[#652210] to-[#501a0a] text-stone-200 text-xs border-b border-amber-950/20 relative z-40">
        <div className="max-w-6xl mx-auto px-4 h-9 flex items-center justify-between gap-4">
          <span className="hidden sm:flex items-center gap-2 font-semibold tracking-wide">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            1985’ten beri Anadolu’nun güvenilir otobüs firması
          </span>
          <div className="flex items-center gap-5 font-semibold ml-auto">
            <a href="tel:08508850000" className="flex items-center gap-1.5 hover:text-white transition-colors">
              <Phone className="w-3.5 h-3.5 text-amber-400" /> 0850 885 00 00
            </a>
            <span className="hidden md:flex items-center gap-1.5 text-stone-300">
              <Mail className="w-3.5 h-3.5 text-amber-400" /> destek@otobusseyahat.com
            </span>
          </div>
        </div>
      </div>

      {/* Ana çubuk (sticky) - Kapadokya taşı/keten tonlu sıcak krem arka plan */}
      <header
        className={`sticky top-0 z-50 bg-anatolian-header backdrop-blur-md border-b transition-all duration-300 ${
          scrolled
            ? 'border-kiremit-600/20 shadow-[0_8px_32px_-6px_rgba(101,34,16,0.12)] h-16'
            : 'border-kiremit-600/10 shadow-[0_4px_24px_-4px_rgba(101,34,16,0.06)] h-[72px]'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 h-full flex items-center justify-between gap-4">
          <Logo />

          {/* Desktop Navigation with Scrollspy Active States */}
          <nav className="hidden md:flex items-center gap-0.5 text-sm font-bold text-slate-600">
            {navLinks.map((l) => {
              const active = getIsActive(l.href);
              return (
                <Link
                  key={l.label}
                  href={l.href}
                  className={`relative px-3.5 py-2 rounded-xl transition-all duration-300 group ${
                    active ? 'text-kiremit-700 bg-white/40' : 'text-slate-600 hover:text-kiremit-750'
                  }`}
                >
                  <span>{l.label}</span>
                  <span
                    className={`absolute bottom-1 left-3.5 right-3.5 h-0.5 bg-kiremit-600 transition-transform duration-300 origin-left ease-[0.22,1,0.36,1] ${
                      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {/* Desktop CTAs */}
            <div className="hidden md:flex items-center gap-2.5">
              <Link href="/biletlerim">
                <Button
                  variant="outline"
                  className="text-xs py-2 px-4 rounded-xl inline-flex items-center gap-1.5 !border-kiremit-600 !text-kiremit-600 hover:!bg-white/75 hover:!text-kiremit-700 transition-all duration-200 active:scale-95"
                >
                  <User className="w-3.5 h-3.5 text-kiremit-500" /> Giriş Yap
                </Button>
              </Link>
              <Link href="/biletlerim">
                <Button
                  className="text-xs py-2 px-4 rounded-xl !bg-gradient-to-r !from-kiremit-600 !to-kiremit-700 hover:!from-kiremit-700 hover:!to-kiremit-800 !text-white hover:!shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 active:scale-95"
                >
                  Üye Ol
                </Button>
              </Link>
            </div>

            {/* Mobile Hamburger menu toggle button */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl bg-white/40 border border-kiremit-600/10 text-slate-700 hover:text-kiremit-700 hover:bg-white transition-colors"
              aria-label="Menüyü aç"
            >
              <Menu className="w-5.5 h-5.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Sliding Mobile Drawer Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Dark blur backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black z-50 md:hidden"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed right-0 top-0 bottom-0 w-[280px] bg-anatolian-header border-l border-kiremit-600/15 shadow-2xl z-50 p-6 md:hidden flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-8">
                  <Logo />
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-1 rounded-lg hover:bg-slate-200/50 text-slate-600 transition-colors"
                    aria-label="Menüyü kapat"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <nav className="flex flex-col gap-2">
                  {navLinks.map((l) => {
                    const active = getIsActive(l.href);
                    return (
                      <Link
                        key={l.label}
                        href={l.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`px-4 py-3 rounded-xl text-sm font-bold transition-all duration-200 flex items-center justify-between ${
                          active
                            ? 'bg-kiremit-600/10 text-kiremit-700'
                            : 'text-slate-600 hover:bg-slate-200/40 hover:text-slate-950'
                        }`}
                      >
                        <span>{l.label}</span>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-kiremit-600" />}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {/* CTAs and Support details inside Drawer */}
              <div className="border-t border-slate-200/60 pt-6 space-y-4">
                <div className="flex flex-col gap-2">
                  <Link href="/biletlerim" onClick={() => setIsMobileMenuOpen(false)} className="w-full">
                    <Button
                      variant="outline"
                      className="w-full justify-center text-sm py-2.5 rounded-xl !border-kiremit-600 !text-kiremit-600 hover:!bg-white/75"
                    >
                      <User className="w-4 h-4 mr-1.5 text-kiremit-500" /> Giriş Yap
                    </Button>
                  </Link>
                  <Link href="/biletlerim" onClick={() => setIsMobileMenuOpen(false)} className="w-full">
                    <Button className="w-full justify-center text-sm py-2.5 rounded-xl !bg-gradient-to-r !from-kiremit-600 !to-kiremit-700 text-white">
                      Üye Ol
                    </Button>
                  </Link>
                </div>

                <div className="text-xs text-slate-500 space-y-1.5 pl-1">
                  <a href="tel:08508850000" className="flex items-center gap-2 hover:text-kiremit-600 transition-colors">
                    <Phone className="w-3.5 h-3.5 text-kiremit-500" /> 0850 885 00 00
                  </a>
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-kiremit-500" /> destek@otobusseyahat.com
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
