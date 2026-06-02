'use client';

import * as React from 'react';
import { api } from '../../lib/api';

export default function DashboardOverviewPage() {
  const [counts, setCounts] = React.useState({ cities: 0, routes: 0, buses: 0 });

  React.useEffect(() => {
    Promise.all([api.listCities(), api.listRoutes(), api.listBuses()])
      .then(([c, r, b]) => setCounts({ cities: c.length, routes: r.length, buses: b.length }))
      .catch(() => undefined);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Genel Bakış</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Şehir" value={counts.cities} />
        <StatCard label="Hat" value={counts.routes} />
        <StatCard label="Otobüs" value={counts.buses} />
      </div>
      <p className="text-sm text-gray-500">
        Soldaki menüden Katalog (şehir/otogar), Hatlar, Otobüsler ve Seferler yönetimine
        geçebilirsiniz.
      </p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
      <span className="text-3xl font-extrabold text-brand-600">{value}</span>
      <span className="block text-sm text-gray-500 mt-1">{label}</span>
    </div>
  );
}
