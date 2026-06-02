import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Otobüs Bileti Satış Platformu',
  description: 'Online otobüs bileti arama ve satın alma platformu',
};

import { CookieBanner } from './CookieBanner';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body className="antialiased min-h-screen bg-gray-50 text-gray-900 font-sans">
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
