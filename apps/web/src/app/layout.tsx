import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import NextTopLoader from 'nextjs-toploader';
import { CookieBanner } from './CookieBanner';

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
  title: 'Otobüs Seyahat — Online Otobüs Bileti',
  description:
    'Anadolu’nun köklü firmasından konforlu ve güvenli şehirlerarası otobüs bileti. Sefer ara, koltuk seç, güvenle satın al.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="antialiased min-h-screen bg-[#faf8f5] text-slate-900 font-sans">
        <NextTopLoader color="#0b5fff" height={3} showSpinner={false} shadow="0 0 10px #0b5fff,0 0 5px #0b5fff" />
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
