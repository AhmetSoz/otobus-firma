import * as React from 'react';
import { CheckCircle, AlertTriangle } from 'lucide-react';

export function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-3xl border border-slate-100 shadow-soft hover:shadow-card transition-shadow p-6 space-y-5">
      <h2 className="font-display font-extrabold text-slate-800 text-base tracking-tight pb-3 border-b border-slate-50">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function Banner({ kind, children }: { kind: 'ok' | 'err'; children: React.ReactNode }) {
  const isSuccess = kind === 'ok';
  return (
    <div 
      className={`border px-4 py-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2.5 shadow-sm transition-all ${
        isSuccess
          ? 'bg-emerald-50 border-emerald-100 text-emerald-800 shadow-emerald-50/5'
          : 'bg-rose-50 border-rose-100 text-rose-800 shadow-rose-50/5'
      }`}
    >
      {isSuccess ? (
        <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
      ) : (
        <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
      )}
      <span>{children}</span>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5 w-full">
      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">{label}</label>
      {children}
    </div>
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 text-sm font-semibold text-slate-700 shadow-sm transition-all"
    />
  );
}
