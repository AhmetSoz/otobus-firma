'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@otobus/ui';
import { 
  LayoutDashboard, 
  Map, 
  Route, 
  Bus, 
  Calendar, 
  LogOut,
  Shield
} from 'lucide-react';
import { type UserProfile } from '@otobus/api-client';
import { api, getAccessToken, setAccessToken } from '../../lib/api';

const NAV = [
  { href: '/dashboard', label: 'Genel', icon: LayoutDashboard },
  { href: '/dashboard/catalog', label: 'Katalog', icon: Map },
  { href: '/dashboard/routes', label: 'Hatlar', icon: Route },
  { href: '/dashboard/buses', label: 'Otobüsler', icon: Bus },
  { href: '/dashboard/trips', label: 'Seferler', icon: Calendar },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    if (!getAccessToken()) {
      router.replace('/');
      return;
    }
    api
      .me()
      .then((p) => {
        setProfile(p);
        setReady(true);
      })
      .catch(() => {
        setAccessToken(null);
        router.replace('/');
      });
  }, [router]);

  const onLogout = async () => {
    try {
      await api.logout();
    } catch {
      // yoksay
    }
    setAccessToken(null);
    router.replace('/');
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400 bg-gray-50 font-sans">
        <div className="flex items-center gap-3">
          <svg className="animate-spin h-5 w-5 text-brand-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="font-semibold text-sm text-gray-600">Yükleniyor…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/60 font-sans flex flex-col">
      <header className="bg-white border-b border-gray-200/80 sticky top-0 z-40 shadow-soft">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center text-white font-extrabold shadow-md shadow-brand-600/10">
              A
            </div>
            <div>
              <span className="font-display font-black text-slate-800 tracking-tight text-sm block">ANADOLU SEYAHAT</span>
              <span className="text-[10px] text-slate-400 font-extrabold tracking-wider uppercase block">Yönetici Paneli</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {profile && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl">
                <Shield className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs text-slate-600 font-semibold">
                  {profile.firstName} {profile.lastName} ·{' '}
                  <span className="text-brand-600">{profile.role}</span>
                </span>
              </div>
            )}
            <Button 
              variant="outline" 
              className="text-xs py-1.5 px-3 rounded-xl flex items-center gap-1.5 font-bold hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors" 
              onClick={onLogout}
            >
              <LogOut className="w-3.5 h-3.5" />
              Çıkış
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col md:flex-row gap-8 flex-grow w-full">
        <aside className="md:w-56 flex-shrink-0">
          <nav className="flex md:flex-col gap-1.5 flex-wrap">
            {NAV.map((item) => {
              const active =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-3 rounded-xl text-xs font-bold tracking-wide uppercase transition-all duration-200 flex items-center gap-3 ${
                    active 
                      ? 'bg-brand-600 text-white shadow-md shadow-brand-600/15' 
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex-grow min-w-0">{children}</main>
      </div>
    </div>
  );
}
