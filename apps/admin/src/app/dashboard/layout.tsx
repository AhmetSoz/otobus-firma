'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@otobus/ui';
import { type UserProfile } from '@otobus/api-client';
import { api, getAccessToken, setAccessToken } from '../../lib/api';

const NAV = [
  { href: '/dashboard', label: 'Genel' },
  { href: '/dashboard/catalog', label: 'Katalog' },
  { href: '/dashboard/routes', label: 'Hatlar' },
  { href: '/dashboard/buses', label: 'Otobüsler' },
  { href: '/dashboard/trips', label: 'Seferler' },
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
      <div className="min-h-screen flex items-center justify-center text-gray-400">Yükleniyor…</div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center text-white font-bold">
              O
            </div>
            <span className="font-bold text-gray-900">Yönetim Paneli</span>
          </div>
          <div className="flex items-center gap-4">
            {profile && (
              <span className="text-sm text-gray-600">
                {profile.firstName} {profile.lastName} ·{' '}
                <span className="text-brand-600">{profile.role}</span>
              </span>
            )}
            <Button variant="outline" className="text-xs py-1.5 px-3" onClick={onLogout}>
              Çıkış
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col md:flex-row gap-6">
        <aside className="md:w-48 flex-shrink-0">
          <nav className="flex md:flex-col gap-1 flex-wrap">
            {NAV.map((item) => {
              const active =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active ? 'bg-brand-500 text-white' : 'text-gray-600 hover:bg-gray-200'
                  }`}
                >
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
