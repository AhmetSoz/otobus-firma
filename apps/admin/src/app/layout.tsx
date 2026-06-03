import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import NextTopLoader from 'nextjs-toploader';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-inter',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-jakarta',
  weight: ['600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Yönetim Paneli - Otobüs Platformu',
  description: 'Uçtan uca online otobüs bileti satış platformu back-office yönetim ekranları',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="antialiased min-h-screen bg-slate-100 text-slate-900 font-sans">
        <NextTopLoader color="#0b5fff" height={3} showSpinner={false} />
        {children}
      </body>
    </html>
  );
}
