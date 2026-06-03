'use client';

import * as React from 'react';
import { api } from '../../lib/api';
import { MapPin, Route, Bus } from 'lucide-react';

export default function DashboardOverviewPage() {
  const [counts, setCounts] = React.useState({ cities: 0, routes: 0, buses: 0 });

  React.useEffect(() => {
    Promise.all([api.listCities(), api.listRoutes(), api.listBuses()])
      .then(([c, r, b]) => setCounts({ cities: c.length, routes: r.length, buses: b.length }))
      .catch(() => undefined);
  }, []);

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      <div>
        <h1 className="font-display font-black text-2xl text-slate-800 tracking-tight">Genel Bakış</h1>
        <p className="text-xs text-slate-400 font-semibold mt-1 uppercase tracking-wider">Sistem Özeti ve İstatistikler</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard label="Tanımlı Şehir" value={counts.cities} icon={MapPin} colorClass="text-brand-600 bg-brand-50" />
        <StatCard label="Aktif Hat" value={counts.routes} icon={Route} colorClass="text-emerald-600 bg-emerald-50" />
        <StatCard label="Tanımlı Otobüs" value={counts.buses} icon={Bus} colorClass="text-orange-600 bg-orange-50" />
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-soft p-6">
        <h2 className="font-bold text-slate-800 text-sm mb-2">Hızlı Erişim Yönlendirmesi</h2>
        <p className="text-sm text-slate-500 leading-relaxed font-medium">
          Sol menüyü kullanarak Katalog (Şehir/Otogar), Hatlar, Otobüsler ve Seferler yönetim ekranlarına
          ulaşabilir, yeni sefer tanımlamaları yapabilir veya otobüs kapasite şablonlarını güncelleyebilirsiniz.
        </p>
      </div>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
}

function StatCard({ label, value, icon: Icon, colorClass }: StatCardProps) {
  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-soft hover:shadow-card hover:border-slate-200/60 p-6 flex items-center justify-between transition-all duration-200">
      <div className="space-y-1">
        <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">{label}</span>
        <span className="font-display text-3xl font-black text-slate-800 tracking-tight block">{value}</span>
      </div>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${colorClass}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}
