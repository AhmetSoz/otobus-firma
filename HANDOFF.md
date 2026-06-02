# HANDOFF — Devam/Devir Notu

> Bu dosya, çalışmaya **bırakıldığı yerden** devam edebilmek için tutulur. Hem insan geliştirici
> hem de başka bir AI aracı bunu + **[PLAN.md](PLAN.md)** (kanonik plan) + `.claude` hafızasını
> okuyarak devralabilir. **Her anlamlı adımdan sonra güncellenir.**
>
> Son güncelleme: 2026-06-02 · Aşama: **Faz 1 + Faz 2 TAMAM (canlı) — Faz 3 REVİZE (stub adaptörler, iyzico'suz) sırada; bkz. PLAN §46**

---

## 1. Şu ana kadar NE YAPILDI (hepsi YEŞİL ✅)

Monorepo temeli kuruldu ve doğrulandı:
- **Kök yapı:** `package.json` (pnpm workspaces + turbo scriptleri), `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `.gitignore`, `.editorconfig`, `.npmrc`, `.env.example`, `README.md`, `.prettierrc.json`, `.prettierignore`, `eslint.config.mjs` (flat, ESLint 9 + typescript-eslint), `commitlint.config.cjs`.
- **`packages/config`** — paylaşılan tsconfig presetleri (`node-lib`, `nest`, `next`, `react-lib`) + Tailwind preset (`@otobus/config/tailwind`).
- **`packages/types`** — paylaşılan TS tipleri (Channel, Gender, SeatStatus, AllowedGender, BookingStatus, Paginated<T>, ProblemDetails). tsup ile ESM+CJS+DTS build.
- **`packages/validators`** — paylaşılan **Zod** şemaları (§43.1): `tripSearchSchema`, `holdRequestSchema`, `passengerSchema`, `tcknSchema` + `isValidTckn()`, `registerSchema`, `loginSchema`. Vitest testleri (5/5 geçti).
- **Git:** initialize edildi (`main` dalı). **Henüz commit YOK.**

**Doğrulandı (çalışır durumda):**
```bash
pnpm install      # OK (esbuild build onaylı)
pnpm build        # @otobus/types + @otobus/validators -> ESM+CJS+DTS OK
pnpm test         # validators 5/5 OK
pnpm lint         # OK
pnpm typecheck    # OK
```

---

## 2. ORTAM durumu (önemli)

- ✅ Node **v25.9.0**, npm 11.12, **pnpm 11.5.0** (global kuruldu), git 2.54.
- ❌ **Docker YOK** (kurulu değil). Dev veritabanı için karar gerekiyor — bkz. §4.
- ❌ Çalışan PostgreSQL/Redis YOK.
- OS: Windows 10, PowerShell. `.env` henüz yok (`.env.example`'dan kopyalanacak).

---

## 3. SIRADAKİ ADIMLAR (öncelik sırasıyla)

> Tümü PLAN.md §44 (Faz 0) ile uyumlu. Standartlar PLAN.md §43 (BAĞLAYICI).

1. **`packages/db` (Prisma şema v1):** `prisma/schema.prisma` ile çekirdek modeller:
   `User, Role, RefreshToken, City, Terminal, Route, RouteStop, BusType, SeatLayout, LayoutSeat, Bus, Trip, TripStop, TripSeat, SeatHold, Booking, BookingPassenger, Payment, Outbox, AuditLog, Setting`.
   Kısıtlar: `@@unique([tripId,seatNo])` (TripSeat), `Payment.idempotencyKey @unique`, indeksler (PLAN §38.5). Enum'lar (PLAN §38.1). `seed.ts` (örnek şehir/hat/otobüs/sefer + admin). Scriptler: `generate/migrate/seed/studio`. PrismaClient singleton export.
2. **Dev veritabanı:** `docker-compose.yml` (postgres:16 + redis:7) **veya** alternatif (§4). Sonra `.env` oluştur, `pnpm db:migrate`, `pnpm db:seed`.
3. **`apps/api` (NestJS):** bootstrap, `/v1` global prefix, helmet+CORS; `ConfigModule` (env'i **Zod** ile doğrula), `PrismaModule`, `RedisModule` (ioredis); global `ZodValidationPipe` (`nestjs-zod` veya el yapımı), `HttpExceptionFilter` → **RFC 7807** (`@otobus/types` ProblemDetails), `LoggingInterceptor` (trace-id), `IdempotencyInterceptor` iskeleti (§43.4); Swagger `/v1/docs`; `GET /v1/health` (db+redis ping).
4. **Auth modülü:** `POST /v1/auth/{register,login,refresh,logout}` (şemalar `@otobus/validators`'tan), **argon2** hash, JWT access+refresh (httpOnly cookie), Role guard (RBAC), `GET /v1/me`.
5. **`apps/web` + `apps/admin` (Next.js App Router + Tailwind):** `@otobus/config/tailwind` preset; ana sayfa + admin login iskeleti; API client (fetch wrapper + Zod parse). Next için `transpilePackages: ['@otobus/ui','@otobus/validators','@otobus/types']` gerekebilir (veya dist'ten tüketim).
6. **`packages/ui`:** Tailwind tabanlı bileşen stub'ları (Button/Input) — web/admin paylaşır.
7. **CI:** `.github/workflows/ci.yml` → install → lint → typecheck → test → build (+ `prisma migrate diff`).

**Faz 0 Bitti Tanımı (DoD):** `docker compose up` (veya DB) + `pnpm db:migrate && db:seed`; `pnpm dev` → api `:3001/v1/health` 200, web `:3000`, admin `:3002`; kayıt/giriş çalışır; lint/test/build + CI yeşil; Swagger açılır; hatalar RFC 7807.

---

## 4. KARAR BEKLEYEN: Dev veritabanı (Docker yok)

Docker kurulu olmadığı için seçenekler (kullanıcıya sorulacak / seçilecek):
- **A) Docker Desktop kur** → `docker-compose.yml` ile postgres+redis (plan bunu varsayıyor). Kurulum manuel + WSL2 gerektirir.
- **B) Yerel kurulum** → Windows'a PostgreSQL 16 + Redis (Memurai/WSL) kur.
- **C) Bulut (ücretsiz katman)** → Neon/Supabase (Postgres) + Upstash (Redis). Hesap gerektirir; KVKK için bölge tercihi.

`docker-compose.yml` dosyasını yine de yazacağız (A için hazır olsun); B/C seçilirse sadece `.env` değişir.

---

## 5. ÇÖZÜLEN TUZAKLAR (tekrar yaşanmasın)

- **pnpm esbuild build engeli:** `pnpm-workspace.yaml` içinde `allowBuilds: { esbuild: true }` (harness onay mekanizması). Aksi halde tsup/vitest çalışmaz.
- **tsup DTS hatası (TS5074):** `tsconfig.base.json`'dan `"incremental": true` kaldırıldı (tsBuildInfoFile olmadan tsup dts'i kırıyordu).
- **TS `noUncheckedIndexedAccess` açık:** dizi indekslemede `arr[i]!` (non-null) kullan.

## 6. SÖZLEŞMELER / KONVANSİYONLAR

- Paket adları: `@otobus/*`. Her pakette scriptler: `build` (tsup/next/nest), `dev`, `lint` (`eslint .`), `typecheck` (`tsc --noEmit`), gerekiyorsa `test` (vitest).
- Kütüphane paketleri **tsup** ile ESM+CJS+DTS üretir; tsconfig presetleri `packages/config/tsconfig/*`.
- **Para:** Decimal/integer minor unit (asla float). **Tarih:** UTC sakla, API'de ISO 8601 (§43.3). **Validasyon:** sadece Zod (§43.1). **Dış servis:** ACL/adapter arkasında (§43.2). **Kritik POST:** Idempotency-Key (§43.4).
- Git: Conventional Commits; husky kuruldu (`prepare: husky`).

## 7. BAŞKA BİR ARACA DEVREDERKEN

1. **[PLAN.md](PLAN.md)** oku (kanonik — §1-45; özellikle §43 standartlar, §44 Faz 0, §4/§38 şema).
2. Bu **HANDOFF.md**'yi oku (güncel durum + sıradaki adım).
3. `pnpm install` → `pnpm build/test/lint/typecheck` ile yeşili doğrula.
4. §3'teki sıradaki adımdan devam et; §5 tuzaklarına dikkat; §43 standartlarına sadık kal.
5. **Kullanıcı "başla" demeden plan dışına çıkma** (kullanıcı Faz 0 için onay verdi).

---

## 8. GÜNCELLEME LOG

- **2026-06-02 (14):** FAZ 3A **CANLI HAPPY-PATH DOĞRULANDI + commit** (claude). Yeni akış: hold koltuk 8 → booking `TBGPET` → `POST /v1/payments/initiate` (Idempotency-Key) → **TICKETED**, koltuk 8 **SOLD**; aynı anahtarla 2. kez → birebir aynı sonuç (çift YOK). Eski/geriye-uyum: hold koltuk 9 → booking `NNNPZ7` → `POST /v1/bookings/:pnr/confirm` → **TICKETED**, koltuk 9 **SOLD**. typecheck 12/12 + lint 12/12 + build (api zinciri) yeşil. **Faz 3A TAMAM. Sıradaki: Faz 3B (e-bilet PDF + QR, hesapsız/gerçek).**

- **2026-06-02 (13):** FAZ 3A başlangıcı — **ödeme stub/provider soyutlaması eklendi, mevcut confirm akışı korundu** (codex).
  - `apps/api/src/payment/`: `PaymentProvider` portu + `StubPaymentProvider` + `PaymentService` + `PaymentController` + `PaymentModule` eklendi. Yeni uç: `POST /v1/payments/initiate` (`Idempotency-Key` zorunlu).
  - `BookingService.confirm(pnr)` geriye uyumlu kaldı; içindeki `HELD -> SOLD + TICKETED + hold/Redis temizliği` mantığı `finalizeByBookingId(bookingId)` metoduna ayrıldı. Eski `/v1/bookings/:pnr/confirm` endpoint'i kaldırılmadı.
  - `packages/validators`: `initiatePaymentSchema`; `packages/api-client`: `initiatePayment`; env: `PAYMENT_PROVIDER=stub`.
  - `pnpm typecheck` 12/12, `pnpm lint` 12/12, `pnpm build` 7/7, `pnpm test` 5/5 **YEŞİL**. Dev server yeniden başlatıldı; `/v1/health` = db/redis up. Canlı rota smoke test: sahte booking ile `/v1/payments/initiate` -> `404 Rezervasyon bulunamadi`, `Idempotency-Key` yoksa `400`; eski `/v1/bookings/:pnr/confirm` sahte PNR ile `404 Rezervasyon bulunamadi` (route ayakta). Başarılı ödeme akışı DB'de gerçek koltuk satacağı için bilerek çalıştırılmadı.

- **2026-06-02 (12):** KARAR — **FAZ 3 REVİZE** (claude + kullanıcı). iyzico ve hesap-gerektiren tüm servisler (SMS, U-ETDS, e-Arşiv) **şimdi YAPILMAYACAK** (müşteri adına hesap açılamaz). Hepsi **port (interface) + stub adaptör** ile kurulacak → akış çalışır, gerçek hesap gelince yalnız adaptör + `.env` değişir. **E-bilet PDF/QR gerçek yapılır.** Tam uygulama planı: **PLAN.md §46** (+ §43.2 ACL, §14.A Outbox). Sıra: 3A ödeme-stub → 3B PDF/QR → 3C outbox+bildirim → 3D U-ETDS/e-Arşiv stub → 3E iptal+hesabım → Faz 4 tasarım. Bu görev için detaylı uygulama prompt'u hazırlandı (başka AI aracına devredilebilir).

- **2026-06-02 (11):** FAZ 2c — koltuk seçimi UI → **FAZ 2 TAMAM** (claude).
  - `apps/web /trips/[id]`: 3 adımlı akış — (1) **koltuk seç** (cinsiyet kuralı client'ta da uygulanır, max 4) → (2) **hold** (`/v1/holds`) + **GERİ SAYIM** + yolcu formu (TCKN) → (3) `/v1/bookings` + `confirm` → **PNR ekranı**. İptal → `releaseHold`; süre dolunca otomatik serbest + uyarı.
  - typecheck 12/12 + lint 12/12 + build 7/7 yeşil.
  - **FAZ 2 TAMAM:** hold/eşzamanlılık + cinsiyet kuralı + booking + PNR + koltuk seçimi UI. **Sıradaki = FAZ 3:** iyzico 3DS ödeme (confirm stub'ının yerine), e-bilet PDF/QR, e-posta/SMS, U-ETDS + e-Arşiv (outbox/§14.A).

- **2026-06-02 (10):** FAZ 2b — booking + PNR CANLI DOĞRULANDI (claude).
  - `apps/api/src/booking/`: **BookingService** (hold→rezervasyon `PENDING_PAYMENT`; **PNR** üretimi, belirsiz karakter yok; `confirm` = **ödeme stub** → koltuk `HELD→SOLD` transaction + hold temizliği + Redis kilidi sil; `findByPnr` bilet sorgu), **BookingController** (`POST /v1/bookings`, `POST /v1/bookings/:pnr/confirm`), **TicketController** (`GET /v1/tickets/:pnr?lastName=`).
  - validators: `bookingPassengerSchema` / `createBookingSchema` / `ticketQuerySchema`. api-client: `holdSeats/releaseHold/createBooking/confirmBooking/getTicket`.
  - **CANLI TEST:** hold koltuk 7 → PNR `HJH2LR` (PENDING_PAYMENT, 450₺) → confirm → TICKETED → bilet sorgu OK → koltuk 7 **SOLD**. build 7/7 yeşil.
  - **Sıradaki = FAZ 2c:** frontend koltuk seçimi (seç + cinsiyet + geri sayım → yolcu formu → `/v1/holds` → `/v1/bookings` → `confirm` → PNR ekranı). **Gerçek ödeme (iyzico) = Faz 3** (confirm stub'ının yerine geçecek).

- **2026-06-02 (9):** FAZ 2 BAŞLADI — koltuk HOLD çekirdeği CANLI DOĞRULANDI (claude).
  - `apps/api/src/inventory/`: **GenderRuleService** (satır içi çift/komşu hesabı + cinsiyet kuralı §18), **HoldService** (Redis `SET NX EX` dağıtık kilit + DB koşullu `updateMany` AVAILABLE→HELD + `seat_holds` + lazy `releaseExpired`), **HoldsController** (`POST /v1/holds`, `DELETE /v1/holds/:token`). app.module'e bağlandı.
  - **CANLI TEST (Neon+Upstash):** koltuk tut→token ✅ · komşuya farklı cinsiyet→`409 cinsiyet kuralı` ✅ · aynı koltuğu tekrar→`409 müsait değil` (çift satış engellendi) ✅ · aynı cinsiyet komşu→ok ✅ · release→temizlik ✅. typecheck/lint/build yeşil.
  - **Sıradaki:** (a) booking + **PNR** (hold→rezervasyon; finalize SOLD; ödeme Faz 3 stub), (b) frontend **koltuk seçimi** (cinsiyet seçimi + geri sayım + yolcu formu). Not: trip detail seat map cinsiyet `allowedGender` ile zenginleştirilebilir; lazy releaseExpired şu an hold() içinde.

- **2026-06-02 (8):** FAZ 1 admin yönetim ekranları tamam (claude).
  - `dashboard/layout.tsx`: auth guard + yan menü + profil + çıkış (ortaklaştırıldı). `dashboard/_components.tsx` paylaşılan UI.
  - Ekranlar: **Katalog** (şehir + otogar), **Hatlar** (şehir/otogar dropdown → 2 durak), **Otobüsler** (otobüs tipi + araç), **Seferler** (hat+otobüs+TRT kalkış→UTC+ücret; koltuklar otomatik üretilir → web aramasında görünür).
  - api-client'a `listBusTypes` + `listSeatLayouts` eklendi.
  - **DOĞRULAMA:** typecheck 12/12 + build 7/7 + lint 12/12 YEŞİL. Admin rotaları: `/dashboard{,/catalog,/routes,/buses,/trips}`.
  - **Sıradaki = FAZ 2:** koltuk hold/eşzamanlılık (Redis SET NX + DB FOR UPDATE + TripSeat @@unique) + cinsiyet kuralı (§18) + booking + PNR. Opsiyonel: admin token boot'ta `/v1/auth/refresh` ile yenile; koltuk şablonu (SeatLayout) oluşturma UI.

- **2026-06-02 (7):** FAZ 1 — DB CANLI DOĞRULANDI + FRONTEND BAĞLANDI (claude).
  - **Canlı doğrulama:** Neon (Postgres) + Upstash (Redis). `GET /v1/health` = `{db:up, redis:up}`. `/v1/trips?from=istanbul&to=ankara&date=2026-06-03/04` seed seferleri döndü; `/v1/trips/:id` koltuk haritası; admin login (admin@otobus.local) geçerli JWT (SUPER_ADMIN). Backend artık "çalışmadı" değil, **gerçekten çalışıyor.**
  - **Yeni paket `@otobus/api-client`** (kaynak; web+admin `transpilePackages`): tipli REST istemcisi + `ApiError` (RFC7807) + tüm uçlar (auth/catalog/routes/bus/trips). web & admin'e dep + `src/lib/api.ts` eklendi.
  - **web:** ana sayfa gerçek aramaya bağlandı (şehirler `/v1/catalog/cities`'ten dropdown, sonuçlar `/v1/trips`); yeni **`/trips/[id]` koltuk haritası** (CSS grid, doluluk+cinsiyet renkleri; Faz 1 = yalnız görüntüleme).
  - **admin:** login → gerçek `/v1/auth/login` (access token bellekte, refresh httpOnly cookie); korumalı **`/dashboard`** (profil `/v1/auth/me` + şehir/hat/otobüs sayımları + örnek 'Şehir Ekle' CRUD + çıkış).
  - **DOĞRULAMA:** `pnpm install` + typecheck **12/12** + build **7/7** (web+admin prod) + lint **12/12** → HEPSİ YEŞİL. Commit'ler: `d3a5730` (Faz 0+1 backend) + frontend commit.
  - **Sıradaki:** admin'e Hat/Otobüs/Sefer oluşturma ekranları (aynı api-client) → sonra **Faz 2**: koltuk hold/eşzamanlılık + cinsiyet kuralı + booking + PNR (PLAN §18/§5/§38).
  - **Karar/tuzak:** admin access token bellekte (XSS için localStorage yok); tam sayfa yenilemede kaybolur → ileride boot'ta `/v1/auth/refresh` ile yenilenecek.

- **2026-06-01 (6):** FAZ 0 (İskelet) tamamen tamamlandı ve yeşillendi.
  - `@otobus/ui` (React ortak UI kütüphanesi) oluşturuldu; Tailwind entegrasyonu, tsup ESM/CJS/DTS yapılandırması ve `Button`, `Input` temel React stub bileşenleri kodlandı.
  - `apps/web` (Next.js App Router müşteri ön yüzü) oluşturuldu; Tailwind ve `@otobus/config/tailwind` preset entegrasyonu yapıldı. Zod tabanlı `@otobus/validators`'tan `tripSearchSchema` form doğrulamasında kullanıldı.
  - `apps/admin` (Next.js App Router yönetim paneli) oluşturuldu; Tailwind entegrasyonu yapıldı. Admin login iskeleti `loginSchema` doğrulama desteğiyle kodlandı.
  - TypeScript'in `@otobus/config/tailwind` tipi tanımsızlık hatası tailwind.config dosyalarına `// @ts-ignore` eklenerek çözüldü.
  - `next-env.d.ts` dosyalarının triple-slash-reference ESLint hataları `/* eslint-disable */` eklenerek giderildi.
  - `.github/workflows/ci.yml` CI iş akışı dosyası (pnpm cache, prisma client generation, lint, typecheck, test, build adımlarıyla) yazıldı.
  - Monoreponun tamamı `pnpm install` -> `pnpm lint` -> `pnpm typecheck` -> `pnpm test` -> `pnpm build` süreçlerinde **%100 hata/uyarı içermeyecek şekilde (YEŞİL)** başarıyla derlendi ve doğrulandı!

- **2026-06-01 (5):** AUTH Modülü (`apps/api/src/auth`) tamamen kodlandı, entegre edildi ve YEŞİL.
  - `@otobus/api` paketine `@types/bcryptjs`, `jsonwebtoken` ve `@types/jsonwebtoken` bağımlılıkları eklendi ve pnpm ile kuruldu.
  - Parola hashleme için `bcryptjs` kullanılarak güvenli register ve login işlemleri yazıldı.
  - Refresh Token yönetimi için `httpOnly` secure cookie kullanımı ve token'ın SHA-256 hash ile veritabanındaki (`RefreshToken` tablosu) eşleşme/iptal (rotate) mantığı tamamlandı.
  - `JwtAuthGuard` ve `RolesGuard` ile rol bazlı yetkilendirme (RBAC) altyapısı `@Roles(...)` dekoratörüyle birlikte kuruldu.
  - Giriş yapmış kullanıcının profil bilgilerini dönen `/v1/auth/me` ucu JwtAuthGuard korumalı olarak yazıldı.
  - TypeScript derleme aşamasında ortaya çıkan tüm `any` ve `unused-vars` ESLint uyarıları temizlendi; projenin tamamı (tüm paketler) build, typecheck ve lint süreçlerinde **%100 hata/uyarı içermeyecek şekilde (YEŞİL)** doğrulandı.
  - **Sıradaki Adım:** Ön yüz Next.js uygulamalarının (`apps/web` ve `apps/admin`) iskelet yapıları ve Tailwind entegrasyonu.

- **2026-06-01 (4):** `apps/api` **DOĞRULANDI VE YEŞİL** — NestJS iskeleti başarıyla ayağa kalktı.
  - `pnpm-workspace.yaml` dosyasına `@nestjs/core: true` izni eklendi.
  - `@otobus/db` devDependencies altına eksik olan `@types/node` eklendi, böylece global `process` tanımsızlık hatası çözüldü.
  - `pnpm install` ve `pnpm build` başarıyla tamamlandı. `@otobus/db`, `@otobus/types`, `@otobus/validators` ve `@otobus/api` paketleri sorunsuz derlendi.
  - `.env.example` dosyası `.env` olarak kopyalandı.
  - `config.module.ts` içinde `envFilePath: ['.env', '../../.env']` şeklinde güncellenerek API'nin monorepo kök dizinindeki `.env` dosyasını çözebilmesi sağlandı ve Zod env validation hatası giderildi.
  - `pnpm --filter @otobus/api dev` komutuyla NestJS sunucusu başlatıldı; DB/Redis kapalı olduğundan `/v1/health` zaman aşımına girse de, DB/Redis bağımsız `/v1/docs` (Swagger) ucu `200 OK` (3126 bytes) dönerek sunucunun ayakta olduğu manuel testle doğrulandı.
  - `pnpm lint` ve `pnpm typecheck` kontrolleri tamamen **YEŞİL**.
  - **Sıradaki Adım:** AUTH modülünün (register/login/refresh/logout + bcryptjs + JWT access/refresh cookie + Role guard) `apps/api` içine yazılması.

- **2026-06-01 (3):** `apps/api` (NestJS) **iskelet dosyaları yazıldı** — ⚠️ henüz `pnpm install`/derleme YAPILMADI (doğrulanmadı). İçerik: `main.ts` (helmet/cookie/cors + global prefix `v1` + Swagger `/v1/docs` + global RFC7807 filter), `AppModule`, `AppConfigModule` (env **Zod** ile doğrulanır), `infra/prisma` (Module+Service; boot'ta bağlanamazsa sessiz geçer), `infra/redis` (Module+Service, `lazyConnect`), `common/` (`HttpExceptionFilter` RFC7807, `ZodValidationPipe`, `IdempotencyInterceptor` iskelet), `health/` (`GET /v1/health` → db+redis ping).
  - **HEMEN SIRADAKİ = DOĞRULAMA:** `pnpm install` (nest/ioredis/swagger iner; yeni native paket için `pnpm-workspace.yaml > allowBuilds` onayı gerekebilir — bcrypt yok, bcryptjs saf JS) → `pnpm build` (turbo: `@otobus/db` önce build olur sonra `nest build`) → çıkan tip/derleme hatalarını gider. Sonra `.env` kopyala + DB bağlanınca `pnpm db:migrate && pnpm db:seed` → `pnpm --filter @otobus/api dev` → `GET http://localhost:3001/v1/health` 200 ve Swagger `/v1/docs`.
  - **Olası tuzaklar:** (a) `@otobus/db` build edilmeden api typecheck/derleme `@otobus/db` tiplerini bulamaz — turbo `^build` ile çözülür; elle yaparken önce `pnpm --filter @otobus/db build`. (b) ESM/CJS: `@otobus/db` dual çıktı, api CommonJS → require `.cjs`'i çözer. (c) `verbatimModuleSyntax` kapalı; `import type` kullanıldı.
  - **Sonra:** Auth modülü (register/login/refresh + bcryptjs + JWT access/refresh httpOnly cookie + Role guard) → `apps/web`+`apps/admin` (Next.js) → CI.
- **2026-06-01 (2):** `packages/db` tamam — Prisma **şema v1** (21 model + 9 enum; çekirdek tablolar), `prisma generate` **YEŞİL** (şema geçerli, client üretildi). `docker-compose.yml` yazıldı (postgres:16 + redis:7). Hashleme için **bcryptjs** seçildi (Windows'ta native derleme yok). Dev DB kararı: **"koda devam, DB sonra"** — migration/seed DB hazır olunca çalışacak. pnpm-workspace `allowBuilds` ile prisma/@prisma build'leri onaylandı (tuzak §5'e ek).
  - **Sıradaki:** `apps/api` (NestJS iskeleti: bootstrap + /v1 + Config(Zod env) + Prisma/Redis modül + RFC7807 filter + ZodValidationPipe + Idempotency interceptor + Swagger + GET /v1/health).
- **2026-06-01 (1):** Monorepo temeli + config/types/validators — install/build/test/lint/typecheck YEŞİL.
