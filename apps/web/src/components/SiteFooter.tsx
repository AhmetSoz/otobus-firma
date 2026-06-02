import Link from 'next/link';
import { Phone, Mail, MapPin } from 'lucide-react';
import { Logo } from './Logo';
import { KilimDivider } from './KilimDivider';

export function SiteFooter() {
  return (
    <footer className="bg-slate-900 text-slate-400">
      <KilimDivider />
      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
        <div className="md:col-span-1">
          <Logo light />
          <p className="mt-4 leading-relaxed font-medium">
            Anadolu’nun köklü firması; şehirlerarası yolculuklarınızda konforlu, güvenli ve sıcak bir
            seyahat.
          </p>
        </div>
        <div>
          <h4 className="font-bold text-white mb-3">Hızlı Erişim</h4>
          <div className="flex flex-col gap-2 font-medium">
            <Link href="/" className="hover:text-white transition-colors">Sefer Ara</Link>
            <Link href="/bilet-sorgula" className="hover:text-white transition-colors">Bilet Sorgula</Link>
          </div>
        </div>
        <div>
          <h4 className="font-bold text-white mb-3">Yasal</h4>
          <div className="flex flex-col gap-2 font-medium">
            <Link href="/kvkk" className="hover:text-white transition-colors">KVKK Aydınlatma Metni</Link>
            <Link href="/mesafeli-satis" className="hover:text-white transition-colors">Mesafeli Satış Sözleşmesi</Link>
            <Link href="/gizlilik" className="hover:text-white transition-colors">Gizlilik ve Çerez Politikası</Link>
          </div>
        </div>
        <div>
          <h4 className="font-bold text-white mb-3">İletişim</h4>
          <ul className="space-y-2.5 font-medium">
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-brand-400 flex-shrink-0" /> 0850 390 00 00
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-brand-400 flex-shrink-0" /> destek@anadoluseyahat.com
            </li>
            <li className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-brand-400 flex-shrink-0" /> Türkiye geneli seferler
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-5 text-center text-xs text-slate-500 font-medium">
          © 2026 Anadolu Seyahat · U-ETDS ve KVKK uyumlu · Güvenli ödeme altyapısı
        </div>
      </div>
    </footer>
  );
}
