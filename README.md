# Otobüs Bileti Platformu (otobus-platform)

Online şehirlerarası otobüs bileti satış platformu — sıfırdan, monorepo.
Tam mimari ve yol haritası için **[PLAN.md](PLAN.md)** dosyasına bakın (kanonik kaynak).

## Teknoloji
TypeScript · Turborepo · NestJS (API) · Next.js (web + admin) · PostgreSQL + Prisma · Redis · Zod · iyzico

## Monorepo yapısı
```
apps/
  web/     # Next.js — müşteri sitesi
  admin/   # Next.js — yönetim paneli
  api/     # NestJS — REST API + worker
packages/
  types/        # paylaşılan TS tipleri
  validators/   # paylaşılan Zod şemaları (FE + BE tek kaynak)
  ui/           # ortak React bileşenleri (tasarım sistemi)
  config/       # eslint / tsconfig / tailwind preset
  db/           # Prisma şema + migration + seed
```

## Geliştirme (kurulum)
> Gereksinimler: Node ≥ 20, pnpm, ve bir PostgreSQL + Redis (docker-compose veya yerel/bulut).

```bash
pnpm install                 # bağımlılıklar
cp .env.example .env         # ortam değişkenleri (Windows: copy)
# docker compose up -d        # (Docker varsa) postgres + redis
pnpm db:migrate              # veritabanı şeması
pnpm db:seed                 # örnek veri
pnpm dev                     # web :3000 · api :3001 · admin :3002
```

## Faz durumu
**Faz 0 — İskelet** (devam ediyor): monorepo, DB şema v1, auth, sağlık ucu, CI.
Sonraki fazlar: katalog/sefer → koltuk/rezervasyon → ödeme → self-servis → yasal → içerik → lansman. (Bkz. PLAN.md §11.)
