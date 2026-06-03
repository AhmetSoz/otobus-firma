'use client';

import * as React from 'react';
import { Button, Input } from '@otobus/ui';
import { ApiError, type BusSummary, type RouteSummary } from '@otobus/api-client';
import { api } from '../../../lib/api';
import { Banner, Card, Field, Select } from '../_components';

export default function TripsPage() {
  const [routes, setRoutes] = React.useState<RouteSummary[]>([]);
  const [buses, setBuses] = React.useState<BusSummary[]>([]);
  const [form, setForm] = React.useState({ routeId: '', busId: '', departureLocal: '', basePrice: '' });
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    api.listRoutes().then(setRoutes).catch(() => undefined);
    api.listBuses().then(setBuses).catch(() => undefined);
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    if (!form.departureLocal) {
      setErr('Kalkış tarihi/saati seçiniz');
      return;
    }
    setBusy(true);
    try {
      const departureAt = new Date(form.departureLocal).toISOString();
      const trip = await api.createTrip({
        routeId: form.routeId,
        busId: form.busId,
        departureAt,
        basePrice: form.basePrice,
      });
      setMsg(
        `Sefer oluşturuldu: ${trip.route.originCity.name} → ${trip.route.destCity.name} · ${new Date(
          trip.departureAt,
        ).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}`,
      );
      setForm({ routeId: '', busId: '', departureLocal: '', basePrice: '' });
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Sefer oluşturulamadı');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      <div>
        <h1 className="font-display font-black text-2xl text-slate-800 tracking-tight">Sefer Yönetimi</h1>
        <p className="text-xs text-slate-400 font-semibold mt-1 uppercase tracking-wider">Aktif Sefer Planlama ve Envanter Oluşturma</p>
      </div>
      {msg && <Banner kind="ok">{msg}</Banner>}
      {err && <Banner kind="err">{err}</Banner>}

      <Card title="Yeni Sefer Oluştur">
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Hat">
            <Select value={form.routeId} onChange={(e) => setForm((f) => ({ ...f, routeId: e.target.value }))}>
              <option value="">Seçiniz</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Otobüs">
            <Select value={form.busId} onChange={(e) => setForm((f) => ({ ...f, busId: e.target.value }))}>
              <option value="">Seçiniz</option>
              {buses.map((b) => (
                <option key={b.id} value={b.id}>{b.plate} · {b.busType.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Kalkış (yerel saat - TRT)">
            <Input
              type="datetime-local"
              value={form.departureLocal}
              onChange={(e) => setForm((f) => ({ ...f, departureLocal: e.target.value }))}
            />
          </Field>
          <Input
            label="Ücret (₺)"
            placeholder="450.00"
            value={form.basePrice}
            onChange={(e) => setForm((f) => ({ ...f, basePrice: e.target.value }))}
          />
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy} className="font-bold">
              {busy ? 'Oluşturuluyor…' : 'Sefer Oluştur'}
            </Button>
          </div>
        </form>
        <p className="text-xs text-gray-400">
          Sefer oluşturulduğunda koltuk envanteri otomatik üretilir ve müşteri sitesinde aramada
          görünür. Kalkış saati TRT girilir, UTC olarak saklanır.
        </p>
      </Card>
    </div>
  );
}
