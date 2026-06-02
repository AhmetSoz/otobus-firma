'use client';

import * as React from 'react';
import { Button, Input } from '@otobus/ui';
import { ApiError, type City, type RouteSummary, type Terminal } from '@otobus/api-client';
import { api } from '../../../lib/api';
import { Banner, Card, Field, Select } from '../_components';

export default function RoutesPage() {
  const [routes, setRoutes] = React.useState<RouteSummary[]>([]);
  const [cities, setCities] = React.useState<City[]>([]);
  const [terminals, setTerminals] = React.useState<Terminal[]>([]);
  const [form, setForm] = React.useState({
    name: '',
    originCityId: '',
    destCityId: '',
    originTerminalId: '',
    destTerminalId: '',
    minutes: '360',
  });
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const reload = React.useCallback(() => {
    api.listRoutes().then(setRoutes).catch(() => undefined);
    api.listCities().then(setCities).catch(() => undefined);
    api.listTerminals().then(setTerminals).catch(() => undefined);
  }, []);
  React.useEffect(reload, [reload]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    setBusy(true);
    try {
      const route = await api.createRoute({
        name: form.name,
        originCityId: form.originCityId,
        destCityId: form.destCityId,
        stops: [
          { terminalId: form.originTerminalId, sequence: 1, kmFromStart: 0, minutesFromStart: 0 },
          {
            terminalId: form.destTerminalId,
            sequence: 2,
            minutesFromStart: Number(form.minutes) || 360,
          },
        ],
      });
      setMsg(`Hat eklendi: ${route.name}`);
      setForm({ name: '', originCityId: '', destCityId: '', originTerminalId: '', destTerminalId: '', minutes: '360' });
      reload();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Hat eklenemedi');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Hatlar</h1>
      {msg && <Banner kind="ok">{msg}</Banner>}
      {err && <Banner kind="err">{err}</Banner>}

      <Card title="Yeni Hat">
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input label="Hat Adı" placeholder="İstanbul - Bursa" value={form.name} onChange={set('name')} />
          <Field label="Süre (dk)">
            <Input type="number" value={form.minutes} onChange={set('minutes')} />
          </Field>
          <Field label="Çıkış Şehri">
            <Select value={form.originCityId} onChange={set('originCityId')}>
              <option value="">Seçiniz</option>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Varış Şehri">
            <Select value={form.destCityId} onChange={set('destCityId')}>
              <option value="">Seçiniz</option>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Çıkış Otogarı">
            <Select value={form.originTerminalId} onChange={set('originTerminalId')}>
              <option value="">Seçiniz</option>
              {terminals.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <Field label="Varış Otogarı">
            <Select value={form.destTerminalId} onChange={set('destTerminalId')}>
              <option value="">Seçiniz</option>
              {terminals.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy} className="font-bold">{busy ? '...' : 'Hat Ekle'}</Button>
          </div>
        </form>
      </Card>

      <Card title="Mevcut Hatlar">
        <div className="flex flex-col gap-2">
          {routes.length === 0 && <span className="text-gray-400 text-sm">Hat yok</span>}
          {routes.map((r) => (
            <div key={r.id} className="text-sm text-gray-700 border-b border-gray-100 pb-2">
              {r.name} {r.active ? '' : '(pasif)'}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
