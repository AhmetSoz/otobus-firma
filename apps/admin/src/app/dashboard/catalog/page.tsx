'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  createCitySchema,
  CreateCityInput,
  createTerminalSchema,
  CreateTerminalInput,
} from '@otobus/validators';
import { Button, Input } from '@otobus/ui';
import { ApiError, type City, type Terminal } from '@otobus/api-client';
import { api } from '../../../lib/api';

export default function CatalogPage() {
  const [cities, setCities] = React.useState<City[]>([]);
  const [terminals, setTerminals] = React.useState<Terminal[]>([]);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const reload = React.useCallback(() => {
    api.listCities().then(setCities).catch(() => undefined);
    api.listTerminals().then(setTerminals).catch(() => undefined);
  }, []);

  React.useEffect(reload, [reload]);

  const cityForm = useForm<CreateCityInput>({
    resolver: zodResolver(createCitySchema),
    defaultValues: { name: '', slug: '' },
  });
  const terminalForm = useForm<CreateTerminalInput>({
    resolver: zodResolver(createTerminalSchema),
    defaultValues: { cityId: '', name: '' },
  });

  const onCity = async (data: CreateCityInput) => {
    setMsg(null);
    setErr(null);
    try {
      const c = await api.createCity(data);
      setMsg(`Şehir eklendi: ${c.name}`);
      cityForm.reset({ name: '', slug: '' });
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Şehir eklenemedi');
    }
  };

  const onTerminal = async (data: CreateTerminalInput) => {
    setMsg(null);
    setErr(null);
    try {
      const t = await api.createTerminal(data);
      setMsg(`Otogar eklendi: ${t.name}`);
      terminalForm.reset({ cityId: '', name: '' });
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Otogar eklenemedi');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Katalog</h1>
      {msg && <Banner kind="ok">{msg}</Banner>}
      {err && <Banner kind="err">{err}</Banner>}

      <Card title="Yeni Şehir">
        <form
          onSubmit={cityForm.handleSubmit(onCity)}
          className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <Input label="Ad" placeholder="Bursa" {...cityForm.register('name')} error={cityForm.formState.errors.name?.message} />
          <Input label="Slug" placeholder="bursa" {...cityForm.register('slug')} error={cityForm.formState.errors.slug?.message} />
          <Input
            label="Plaka"
            type="number"
            placeholder="16"
            {...cityForm.register('plateCode', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
            error={cityForm.formState.errors.plateCode?.message}
          />
          <Button type="submit" disabled={cityForm.formState.isSubmitting} className="h-10 font-bold">Ekle</Button>
        </form>
        <Chips items={cities.map((c) => `${c.name} (${c.slug})`)} empty="Şehir yok" />
      </Card>

      <Card title="Yeni Otogar / Terminal">
        <form
          onSubmit={terminalForm.handleSubmit(onTerminal)}
          className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">Şehir</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded bg-white" {...terminalForm.register('cityId')}>
              <option value="">Seçiniz</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {terminalForm.formState.errors.cityId && (
              <span className="text-xs text-red-500">{terminalForm.formState.errors.cityId.message}</span>
            )}
          </div>
          <Input label="Ad" placeholder="Bursa Terminali" {...terminalForm.register('name')} error={terminalForm.formState.errors.name?.message} />
          <Input label="Kod" placeholder="BRS" {...terminalForm.register('code')} error={terminalForm.formState.errors.code?.message} />
          <Button type="submit" disabled={terminalForm.formState.isSubmitting} className="h-10 font-bold">Ekle</Button>
        </form>
        <Chips items={terminals.map((t) => t.name)} empty="Otogar yok" />
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
      <h2 className="text-base font-bold text-gray-900">{title}</h2>
      {children}
    </section>
  );
}
function Chips({ items, empty }: { items: string[]; empty: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.length === 0 ? (
        <span className="text-gray-400 text-sm">{empty}</span>
      ) : (
        items.map((t, i) => (
          <span key={i} className="bg-gray-100 text-gray-700 text-sm px-3 py-1 rounded-full">{t}</span>
        ))
      )}
    </div>
  );
}
function Banner({ kind, children }: { kind: 'ok' | 'err'; children: React.ReactNode }) {
  const cls = kind === 'ok' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700';
  return <div className={`border px-4 py-2 rounded text-sm ${cls}`}>{children}</div>;
}
