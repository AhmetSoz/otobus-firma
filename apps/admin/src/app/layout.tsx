import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="tr">
      <body className="antialiased min-h-screen bg-gray-100 text-gray-900 font-sans">
        {children}
      </body>
    </html>
  );
}
