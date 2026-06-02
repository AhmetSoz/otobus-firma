'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shield, FileText, Lock, ChevronRight } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

interface LegalPageLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function LegalPageLayout({ title, children }: LegalPageLayoutProps) {
  const pathname = usePathname();

  const links = [
    { href: '/kvkk', label: 'KVKK Aydınlatma Metni', icon: Shield },
    { href: '/mesafeli-satis', label: 'Mesafeli Satış Sözleşmesi', icon: FileText },
    { href: '/gizlilik', label: 'Gizlilik ve Çerez Politikası', icon: Lock },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans">
      <SiteHeader />

      {/* Breadcrumb Section */}
      <div className="bg-white border-b border-slate-100 py-3.5">
        <div className="max-w-6xl mx-auto px-4 flex items-center gap-2 text-xs font-bold text-slate-500">
          <Link href="/" className="hover:text-brand-600 transition-colors">
            Ana Sayfa
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-800 font-extrabold">{title}</span>
        </div>
      </div>

      {/* Main content grid */}
      <main className="flex-grow max-w-6xl w-full mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Sidebar Navigation */}
          <aside className="lg:col-span-4 w-full bg-white rounded-2xl border border-slate-100 p-5 shadow-soft space-y-2">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider px-3 mb-4">
              Bilgi Toplumu Hizmetleri
            </h3>
            <nav className="flex flex-col gap-1.5">
              {links.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-brand-50 text-brand-700 border border-brand-100'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-brand-600' : 'text-slate-400'}`} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>

          {/* Right Document Content */}
          <article className="lg:col-span-8 w-full bg-white rounded-3xl border border-slate-100 p-8 shadow-soft">
            <div className="prose prose-slate max-w-none text-slate-600 font-medium text-sm leading-relaxed space-y-6">
              {children}
            </div>
          </article>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
