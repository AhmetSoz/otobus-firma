'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createCitySchema, CreateCityInput } from '@otobus/validators';
import { Button, Input } from '@otobus/ui';
import { ApiError, type City, type RouteSummary, type BusSummary, type UserProfile } from '@otobus/api-client';
import { api, getAccessToken, setAccessToken } from '../../lib/api';

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [cities, setCities] = React.useState<City[]>([]);
  const [routes, setRoutes] = React.useState<RouteSummary[]>([]);
  const [buses, setBuses] = React.useState<BusSummary[]>([]);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const reload = React.useCallback(() => {
    Promise.all([api.listCities(), api.listRoutes(), api.listBuses()])
      .then(([c, r, b]) => {
        setCities(c);
        setRoutes(r);
        setBuses(b);
      })
      .catch(() => undefined);
  }, []);

  React.useEffect(() => {
    if (!getAccessToken()) {
      router.replace('/');
      return;
    }
    api
      .me()
      .then((p) => setProfile(p))
      .catch(() => {
        setAccessToken(null);
        router.replace('/');
      });
    reload();
  }, [router, reload]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateCityInput>({
    resolver: zodResolver(createCitySchema),
    defaultValues: { name: '', slug: '' },
  });

  const onCreateCity = async (data: CreateCityInput) => {
    setMsg(null);
    setErr(null);
    try {
      const city = await api.createCity(data);
      setMsg(`Şehir eklendi: ${city.name}`);
      reset({ name: '', slug: '' });
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Şehir eklenemedi');
    }
  };

  const onLogout = async () => {
    try {
      await api.logout();
    } catch {
      // yoksay
    }
    setAccessToken(null);
    router.replace('/');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold text-gray-900">Yönetim Paneli</h1>
          <div className="flex items-center gap-4">
            {profile && (
              <span className="text-sm text-gray-600">
                {profile.firstName} {profile.lastName} · <span className="text-brand-600">{profile.role}</span>
              </span>
            )}
            <Button variant="outline" className="text-xs py-1.5 px-3" onClick={onLogout}>
              Çıkış
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="Şehir" value={cities.length} />
          <StatCard label="Hat" value={routes.length} />
          <StatCard label="Otobüs" value={buses.length} />
        </div>

        <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-base font-bold text-gray-900 mb-4">Yeni Şehir Ekle</h2>
          {msg && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded text-sm mb-4">{msg}</div>}
          {err && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded text-sm mb-4">{err}</div>}
          <form onSubmit={handleSubmit(onCreateCity)} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <Input label="Şehir Adı" placeholder="Bursa" {...register('name')} error={errors.name?.message} />
            <Input label="Slug" placeholder="bursa" {...register('slug')} error={errors.slug?.message} />
            <Input
              label="Plaka Kodu"
              type="number"
              placeholder="16"
              {...register('plateCode', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
              error={errors.plateCode?.message}
            />
            <Button type="submit" disabled={isSubmitting} className="h-10 font-bold">
              {isSubmitting ? '...' : 'Ekle'}
            </Button>
          </form>
        </section>

        <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-base font-bold text-gray-900 mb-4">Şehirler</h2>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <span key={c.id} className="bg-gray-100 text-gray-700 text-sm px-3 py-1 rounded-full">
                {c.name} <span className="text-gray-400">({c.slug})</span>
              </span>
            ))}
            {cities.length === 0 && <span className="text-gray-400 text-sm">Henüz şehir yok.</span>}
          </div>
        </section>

        <p className="text-xs text-gray-400">
          Hat, Otobüs ve Sefer oluşturma ekranları sıradaki adımda eklenecek (aynı API client ile).
        </p>
      </main>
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
