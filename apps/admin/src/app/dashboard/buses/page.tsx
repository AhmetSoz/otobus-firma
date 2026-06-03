'use client';

import * as React from 'react';
import { Button, Input } from '@otobus/ui';
import {
  ApiError,
  type BusSummary,
  type BusTypeSummary,
  type SeatLayoutSummary,
} from '@otobus/api-client';
import { api } from '../../../lib/api';
import { Banner, Card, Field, Select } from '../_components';

export default function BusesPage() {
  const [buses, setBuses] = React.useState<BusSummary[]>([]);
  const [types, setTypes] = React.useState<BusTypeSummary[]>([]);
  const [layouts, setLayouts] = React.useState<SeatLayoutSummary[]>([]);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const [typeForm, setTypeForm] = React.useState({ name: '', layoutId: '', features: '' });
  const [busForm, setBusForm] = React.useState({ plate: '', busTypeId: '' });

  const reload = React.useCallback(() => {
    api.listBuses().then(setBuses).catch(() => undefined);
    api.listBusTypes().then(setTypes).catch(() => undefined);
    api.listSeatLayouts().then(setLayouts).catch(() => undefined);
  }, []);
  React.useEffect(reload, [reload]);

  const onCreateType = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await api.createBusType({
        name: typeForm.name,
        layoutId: typeForm.layoutId,
        features: typeForm.features
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setMsg('Otobüs tipi eklendi');
      setTypeForm({ name: '', layoutId: '', features: '' });
      reload();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Otobüs tipi eklenemedi');
    }
  };

  const onCreateBus = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      await api.createBus({ plate: busForm.plate, busTypeId: busForm.busTypeId, active: true });
      setMsg('Otobüs eklendi');
      setBusForm({ plate: '', busTypeId: '' });
      reload();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Otobüs eklenemedi');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      <div>
        <h1 className="font-display font-black text-2xl text-slate-800 tracking-tight">Otobüs Yönetimi</h1>
        <p className="text-xs text-slate-400 font-semibold mt-1 uppercase tracking-wider">Otobüs Modelleri, Kapasite Düzenleri ve Aktif Plakalar</p>
      </div>
      {msg && <Banner kind="ok">{msg}</Banner>}
      {err && <Banner kind="err">{err}</Banner>}

      <Card title="Yeni Otobüs Tipi">
        <form onSubmit={onCreateType} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <Input
            label="Ad"
            placeholder="Travego 2+1"
            value={typeForm.name}
            onChange={(e) => setTypeForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Field label="Koltuk Şablonu">
            <Select
              value={typeForm.layoutId}
              onChange={(e) => setTypeForm((f) => ({ ...f, layoutId: e.target.value }))}
            >
              <option value="">Seçiniz</option>
              {layouts.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.type})
                </option>
              ))}
            </Select>
          </Field>
          <Input
            label="Özellikler (virgülle)"
            placeholder="wifi, usb, tv"
            value={typeForm.features}
            onChange={(e) => setTypeForm((f) => ({ ...f, features: e.target.value }))}
          />
          <Button type="submit" className="h-10 font-bold">
            Ekle
          </Button>
        </form>
        <p className="text-xs text-gray-400">
          Koltuk şablonları şu an seed ile gelir; şablon oluşturma ekranı ileride eklenecek.
        </p>
      </Card>

      <Card title="Yeni Otobüs (Araç)">
        <form onSubmit={onCreateBus} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <Input
            label="Plaka"
            placeholder="16 ABC 123"
            value={busForm.plate}
            onChange={(e) => setBusForm((f) => ({ ...f, plate: e.target.value }))}
          />
          <Field label="Otobüs Tipi">
            <Select
              value={busForm.busTypeId}
              onChange={(e) => setBusForm((f) => ({ ...f, busTypeId: e.target.value }))}
            >
              <option value="">Seçiniz</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit" className="h-10 font-bold">
            Ekle
          </Button>
        </form>
        <div className="flex flex-wrap gap-2.5 pt-2">
          {buses.length === 0 ? (
            <span className="text-slate-400 text-xs font-semibold">Kayıtlı otobüs bulunamadı.</span>
          ) : (
            buses.map((b) => (
              <span 
                key={b.id} 
                className="bg-slate-50 border border-slate-100 text-slate-600 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-sm hover:bg-slate-100 hover:text-slate-700 transition-all duration-200 animate-fade-in"
              >
                <span className="px-1.5 py-0.5 rounded bg-brand-50 border border-brand-100 text-brand-700 text-[9px] font-black">{b.plate}</span>
                <span className="text-slate-400">•</span>
                <span>{b.busType.name}</span>
              </span>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
