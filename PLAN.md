# Online Otobüs Bileti Satış Platformu — Detaylı Uygulama Planı

> Referans: köklü bir şehirlerarası otobüs firmasının online bilet platformu (benzer kapsam)
> Hazırlanma tarihi: 01.06.2026
> Bu dosya **ortak/paylaşılan** plandır: hem geliştiriciler hem de diğer AI araçları bu planı takip edebilir.

---

## 1. Bağlam (Neden / Ne / Hedef)

Babanın patronu, köklü bir şehirlerarası otobüs firmasının sitesi benzeri **uçtan uca online otobüs bileti satış platformu** istiyor: sefer arama, koltuk seçimi (cinsiyet kurallı), ödeme (iyzico), e-bilet, üyelik, bilet sorgulama/iptal, ofis/acente yönetimi ve tüm verinin bir veritabanında tutulması.

**Kararlaştırılan kapsam:**
- Rezervasyon motoru dahil **her şey sıfırdan** kurulacak (koltuk envanteri, sefer/hat yönetimi, fiyatlandırma, ofis/acente). Tam kontrol, en profesyonel yol.
- Kriter: **en güvenilir, en güçlü, bakımı kolay, spagetti olmayan** mimari.
- Ödeme: **iyzico** (3D Secure + taksit).
- Geliştirme: **çoğunlukla kullanıcı + AI** → aşamalı, önceliklendirilmiş, gerçekçi yol haritası.

**Hedeflenen sonuç:** Yoğun dönemlerde (bayram) bile çift satış/koltuk çakışması yapmayan, ödeme bütünlüğü garantili, yasal yükümlülükleri (U-ETDS, KVKK, e-Arşiv) karşılayan, yönetilebilir bir platform.

---

## 2. Önerilen Teknoloji Yığını (gerekçeli)

"Spagetti olmasın, en sağlam olsun" kriterinin cevabı: **uçtan uca TypeScript + katmanlı/modüler mimari + ilişkisel veritabanı (ACID).** Para ve koltuk envanteri söz konusu olduğunda esnek/şemasız değil, **kuralları veritabanı seviyesinde garanti eden** bir yapı şart.

| Katman | Seçim | Neden |
|---|---|---|
| Dil | **TypeScript (uçtan uca)** | Frontend+backend tek dil, paylaşılan tipler, az hata |
| Backend | **NestJS** | Modüler, dependency injection, katmanlı; "spagetti"yi mimari olarak engeller |
| Frontend (site) | **Next.js (App Router) + React + Tailwind** | SEO güçlü (sefer/hat sayfaları için kritik), SSR, hızlı |
| Yönetim paneli | **Next.js (ayrı app, aynı monorepo)** | Back-office CRUD, raporlar |
| Veritabanı | **PostgreSQL** | ACID, transaction, `SELECT ... FOR UPDATE`, unique constraint → çift satış imkânsız |
| ORM | **Prisma** | Tip güvenli; karmaşık para/envanter işlemlerinde raw SQL/transaction da kullanılır |
| Cache / kilit / kuyruk | **Redis** | Koltuk kilidi (TTL), rate-limit, oturum, arka plan işleri |
| Monorepo | **Turborepo (veya Nx)** | `apps/` + `packages/` (paylaşılan tip/ui/config), tek repoda düzen |
| Ödeme | **iyzico** | 3DS, taksit, kart saklama (token), iyi dokümantasyon |
| Altyapı | **Docker + GitHub Actions CI/CD** | Tekrarlanabilir, güvenilir dağıtım |

**Alternatif (eşdeğer güçte):** **.NET 8 + ASP.NET Core + EF Core + PostgreSQL** de birebir karşılığıdır ve Türkiye'de banka Sanal POS entegrasyonlarında olgundur.

**Mimari ilkeler (spagetti'ye karşı):** modül başına net sınır (controller → service → repository), iş kuralları service katmanında, para `integer minor unit` veya `Decimal` (asla float), her dış servis (iyzico, SMS, U-ETDS) bir **adapter/ACL** arkasında (§43.2), tüm girişler **paylaşılan Zod şemalarıyla** doğrulanır (FE+BE tek kaynak, §43.1), kritik akışlar **idempotent** (§43.4).

> **Validasyon standardı:** Proje genelinde **Zod** kullanılır (class-validator ile karışık değil). Detaylar: **§43 Mühendislik Standartları**.

---

## 3. Domain (İş Kuralları) — Türkiye'ye özgü kritik noktalar

1. **Cinsiyet koltuk kuralı:** Yalnız seyahat eden bir kadının yanına (2'li koltuk çiftinde) tanımadığı erkek, erkeğin yanına tanımadığı kadın oturtulamaz. Bir koltuk satılınca komşu koltuğun "izin verilen cinsiyeti" güncellenir (aynı rezervasyondaki kişiler hariç).
2. **PNR:** Her rezervasyona benzersiz PNR kodu.
3. **Maksimum koltuk:** Tek işlemde en fazla 4 koltuk.
4. **İptal/değişiklik penceresi:** Kalkışa **son 6 saat** kala bilet açığa alınamaz/değiştirilemez/iptal edilemez. Kural motoru gerekiyor.
5. **Açık bilet (open ticket):** Tarihi sonradan belirlenecek bilet desteği (firma isterse).
6. **Çoklu kanal:** Aynı koltuk envanteri hem web'den hem gişeden (ofis/acente) satılır → tek "doğru kaynak" (single source of truth) veritabanı.
7. **Ara duraklar / segment fiyatı:** Bir hat ara duraklara sahip olabilir; A→B ile A→C farklı fiyat/koltuk müsaitliği demektir.
8. **2+1 / 2+2 düzen:** Otobüs tipine göre koltuk şeması.

---

## 4. Veritabanı Şeması (ana tablolar)

> PostgreSQL. Para alanları `numeric(12,2)` veya minor-unit `integer`. Tüm tablolarda `created_at/updated_at`, kritik tablolarda `audit_log`.

**Kimlik & kullanıcı**
- `users` (admin/ofis personeli/müşteri), `roles`, `refresh_tokens`
- `customers` (profil, doğum tarihi), `customer_consents` (KVKK açık rıza kayıtları)

**Katalog**
- `cities`, `terminals` (otogar), `stops` (durak)
- `routes` (hat: origin→destination), `route_stops` (sıralı duraklar + km/süre)

**Araç & koltuk şablonu**
- `bus_types`, `seat_layouts` (2+1, 2+2 şablon), `layout_seats` (şablon koltuk no/konum)
- `buses` (plaka, tip), `bus_features` (wifi, priz, TV...)

**Sefer & envanter**
- `trips` (sefer: route_id, bus_id, kalkış datetime, durum, para birimi)
- `trip_stops` (sefere özel duraklar + saatler)
- `trip_seats` (sefere ait materyalize koltuk haritası: trip_id, seat_no, **status** [available/held/sold/blocked], **gender** [empty/male/female], passenger_id) — **(trip_id, seat_no)** unique
- `seat_holds` (geçici tutma: trip_id, seat_no, hold_token, expires_at) — birincil kilit Redis'te, DB yedek

**Fiyatlandırma**
- `fares` (segment/hat bazlı temel fiyat), `pricing_rules`, `discounts`, `promo_codes`

**Rezervasyon & bilet**
- `bookings` (PNR, customer_id, **channel** [web/office/agency], status, total_amount, currency)
- `booking_passengers` (booking_id, trip_seat_ref, ad/soyad, **TCKN**, cinsiyet, telefon, yolcu tipi [tam/öğrenci/çocuk])
- `tickets` (e-bilet: pnr, qr, pdf_url, durum)

**Ödeme & finans**
- `payments` (booking_id, provider=iyzico, provider_ref, amount, taksit, status, **maskelenmiş kart**, 3ds sonucu)
- `refunds` (iade), `cancellations` (iptal kaydı + kural sonucu)

**Operasyon & uyum**
- `offices`, `agencies`, `agency_commissions`
- `uetds_records` (U-ETDS bildirim durumu)
- `invoices` (e-Arşiv/e-bilet durumu)
- `notifications_log` (e-posta/SMS), `audit_log`, `settings`

**İçerik**
- `cms_pages`, `blog_posts`, `faqs`, `popular_routes`, `shuttle_routes` (servis güzergahları)

---

## 5. Çekirdek Akış: Arama → Koltuk → Ödeme → Bilet

1. **Sefer arama:** nereden/nereye/tarih (+ gidiş-dönüş) → uygun seferler, fiyat, kalkış saati, otobüs tipi.
2. **Sefer seçimi:** koltuk haritası çekilir; her koltuğun durumu + izin verilen cinsiyet hesaplanır.
3. **Koltuk seçimi (KRİTİK):** seçilen koltuk(lar) için **hold** isteği:
   - Redis'te atomik kilit: `SET hold:{trip}:{seat} {token} NX EX 600` (10 dk TTL).
   - Cinsiyet kuralı + max 4 koltuk kontrolü.
   - DB'de `seat_holds` kaydı (yedek + denetim).
4. **Yolcu bilgileri:** ad/soyad, **TCKN doğrulama**, cinsiyet (koltuk hold'u ile eşleşmeli), telefon.
5. **Rezervasyon oluştur:** PNR üretilir, `bookings` + `booking_passengers` yazılır (status=pending).
6. **Ödeme (iyzico 3DS):** BIN sorgu ile taksit seçenekleri → 3D Secure → callback doğrulama.
7. **Finalizasyon (idempotent, transaction içinde):**
   - `trip_seats.status = sold`, komşu koltuk cinsiyet kuralı güncelle.
   - `payments` kaydı, bilet (PDF + QR) üretimi.
   - E-posta + SMS gönder, **U-ETDS bildirimi**, **e-Arşiv/e-bilet** kaydı.
8. **Başarısız/iptal/timeout:** hold serbest bırakılır, koltuk available'a döner.

**Çift satışa karşı garanti:** Redis kilidi + DB transaction (`SELECT ... FOR UPDATE`) + `trip_seats` üzerinde unique kısıt birlikte → aynı koltuk iki kez satılamaz. Bu projenin **en riskli ve en önemli** teknik parçası; yük testiyle (k6) doğrulanmalı.

---

## 6. Ödeme (iyzico) Detayı

- **Checkout/3DS akışı** + taksit (BIN sorgu ile banka/taksit seçenekleri).
- **Kart verisi asla bizde tutulmaz** (yalnız maskeli kart + iyzico token) → PCI-DSS kapsamı minimumda (SAQ A).
- **Idempotency key** ile çift çekim engellenir; callback imza/doğrulama.
- **İade (refund) API**'si iptal akışına bağlanır; kısmi iade desteği.
- Tüm para hareketleri `audit_log` + `payments`/`refunds` ile izlenir. Mutabakat (reconciliation) raporu.

---

## 7. Yönetim Paneli (Back-office)

- **Sefer yönetimi:** hat, sefer planı, otobüs atama, saat, durum (iptal/gecikme).
- **Koltuk/envanter:** koltuk bloklama, manuel satış, doluluk görünümü.
- **Fiyat:** segment fiyatı, indirim, promosyon kodu.
- **Gişe/ofis satışı:** personel girişiyle aynı envanterden satış (web ile çakışmasız).
- **Acente:** acente tanımı, komisyon, satış raporu.
- **Müşteri & bilet:** sorgu, iptal/değişiklik (kural motoruyla), iade.
- **Raporlar:** satış, ciro, doluluk oranı, kanal kırılımı.
- **İçerik:** blog, SSS, popüler hatlar, servis güzergahları, sayfalar.
- **Roller (RBAC):** süper admin, admin, ofis personeli, acente, müşteri. Admin/ofis için **2FA**.

---

## 8. Müşteri Tarafı Özellikleri

- Üyelik / giriş, profil, geçmiş biletler.
- **Bilet sorgulama** (PNR + soyad/telefon), **iptal/değişiklik** (6 saat kuralı).
- E-bilet (PDF + QR), e-posta/SMS bildirimi.
- **"Yolcum Nerede"** (sefer durumu / araç konumu — başta manuel/tahmini, sonra GPS).
- **Servis güzergahları** (ücretsiz şehir içi servis bilgisi).
- Popüler hatlar, SSS, blog, iletişim, ofis/acente listesi — SEO uyumlu.

---

## 9. Güvenlik & Yasal Uyum (atlanamaz)

**Güvenlik**
- JWT access+refresh (httpOnly cookie), RBAC, admin'de 2FA.
- Rate-limit + brute-force koruması, hassas uçlarda CAPTCHA.
- Girdi doğrulama (zod/class-validator), ORM ile SQL injection koruması, `helmet` güvenli başlıklar, HTTPS/HSTS.
- Secrets yönetimi (env/vault), `audit_log`, Cloudflare (WAF/DDoS).

**Yasal (Türkiye — gerçek yükümlülükler, kodla bitmez, hesap/onay gerekir)**
- **U-ETDS** (Ulaştırma Bakanlığı elektronik takip): yolcu manifestosu bildirimi **yasal zorunluluk**. Bakanlıktan kullanıcı/erişim alınmalı.
- **KVKK:** aydınlatma metni, açık rıza yönetimi, veri minimizasyonu, saklama/silme, **VERBİS** kaydı.
- **e-Arşiv Fatura / e-Bilet (GİB):** satışlarda elektronik bilet/fatura. Doğrudan GİB veya özel entegratör (Logo/Mikro/Foriba vb.).
- **İYS (İleti Yönetim Sistemi):** ticari SMS/e-posta için izin kaydı (SMS sağlayıcı: Netgsm/İleti Merkezi).
- **Mesafeli satış sözleşmesi, gizlilik politikası, çerez politikası, iptal/iade koşulları.**

---

## 10. Altyapı / DevOps / Test

- **Monorepo:** `apps/web`, `apps/admin`, `apps/api`; `packages/types`, `packages/ui`, `packages/config`, `packages/db`.
- **Ortamlar:** dev / staging / prod. Docker Compose (dev: postgres+redis), prod'da konteyner.
- **Hosting:** API+DB için VPS (Hetzner/DigitalOcean) veya managed (Neon/Supabase PG + Railway/Render). KVKK için **veri Türkiye/AB bölgesinde** tercih edilmeli. Web Vercel olabilir.
- **CI/CD:** GitHub Actions (lint → test → build → deploy). DB migration (Prisma) pipeline'a bağlı.
- **Yedekleme:** günlük otomatik DB yedeği + point-in-time recovery. Dosyalar (PDF/QR) S3 uyumlu depo.
- **İzleme:** Sentry (hata), uptime, loglama, metrik.
- **Test:** unit (Jest), entegrasyon (test DB), e2e (Playwright). **Özellikle:** koltuk eşzamanlılık testleri + iyzico sandbox ödeme testleri + **k6 yük testi (bayram senaryosu)**.

---

## 11. Aşamalı Yol Haritası (solo + AI için gerçekçi)

| Faz | İçerik | Tahmini süre* |
|---|---|---|
| **0 — İskelet** | Monorepo, CI/CD, DB şema v1, auth, tasarım sistemi, ortamlar | 1–2 hafta |
| **1 — Katalog & Sefer** | Şehir/otogar/hat, otobüs tipi & koltuk şablonu, sefer planlama, admin CRUD, public arama+liste | 2–3 hafta |
| **2 — Koltuk & Rezervasyon çekirdeği** | Koltuk haritası, cinsiyet kuralı, **hold/kilit eşzamanlılık**, rezervasyon, PNR (EN ZOR) | 3–4 hafta |
| **3 — Ödeme** | iyzico 3DS, taksit, finalizasyon, iade, bilet PDF/QR, e-posta/SMS | 2–3 hafta |
| **4 — Müşteri self-servis** | Üyelik, bilet sorgulama, iptal/değişiklik, geçmiş | 2 hafta |
| **5 — Yasal & operasyon** | U-ETDS, e-Arşiv/e-bilet, KVKK rıza, sözleşmeler, gişe/ofis & acente satış | 2–3 hafta |
| **6 — İçerik & ekstra** | CMS, blog, SSS, popüler hatlar, servis güzergahları, "Yolcum Nerede", SEO | 1–2 hafta |
| **7 — Sertleştirme & lansman** | Yük testi, güvenlik denetimi, izleme, yedek, performans, beta, lansman | 2–3 hafta |
| **8 — (Opsiyonel) Mobil** | React Native (TS tekrar kullanımı) iOS/Android | sonraki sürüm |

\* Odaklı çalışmayla **kaba toplam ~4–6 ay**. Yarı zamanlı ise uzar. Fazlara bölününce her parça yönetilebilir ve her fazın sonunda çalışan/gösterilebilir bir şey çıkar.

---

## 12. Dürüst Gerçeklik Kontrolü

**En riskli/dikkat gerektiren parçalar:**
- Koltuk eşzamanlılığı (çift satış) ve ödeme bütünlüğü/idempotency → asla kolaya kaçılmamalı.
- Bayram zirvelerinde yük → erken yük testi.
- U-ETDS ve e-Arşiv → yasal, kodla bitmiyor; **dış hesap/onay** gerekiyor.

**Kodla çözülemeyen, önceden başlatılması gereken işler:**
- iyzico üye iş yeri başvurusu ve onayı.
- U-ETDS erişim bilgileri (Ulaştırma Bakanlığı), **yetki belgesi (D1/D2)** firmanın elinde olmalı.
- e-Arşiv entegratör seçimi (GİB veya özel), GİB başvurusu.
- SMS sağlayıcı + İYS kaydı, KVKK VERBİS kaydı.
- Domain, SSL, hosting/KVKK veri yeri kararı.

**Tavsiye:** İlerleyen aşamada hazır rezervasyon kanallarına (obilet/biletall vb.) satış kanalı entegrasyonu gündeme gelebilir; v1'de kendi motorumuza odaklanıp bunu opsiyonel bırakıyoruz.

---

## 13. Doğrulama (nasıl test edeceğiz)

- **Birim/entegrasyon:** kural motorları (cinsiyet, iptal 6 saat, fiyat) ve repository'ler için testler; `pnpm test`.
- **Eşzamanlılık:** aynı koltuğa paralel N istek atan test → tek satış garantisi.
- **Ödeme:** iyzico **sandbox** ile başarılı/başarısız/3DS iptal senaryoları; iade akışı.
- **E2E (Playwright):** arama → koltuk → yolcu → ödeme(sandbox) → bilet e-postası — tam akış.
- **Yük (k6):** arama ve koltuk-hold uçlarında bayram seviyesi eşzamanlı yük.
- **Manuel kabul:** her fazın sonunda staging'de demo; admin panelinden sefer açıp web'den bilet alma turu.

---

## 14. Detaylı İncelemede Eklenen Geliştirmeler

> İşaretler: **[baştan]** = mimaride baştan kurulmalı (sonradan eklemek pahalı). **[v1.1+]** = çekirdek sonrası artımlı eklenir.

**A. Güvenilirlik mimarisi (en kıymetli ek) [baştan]**
- **Transactional Outbox + iş kuyruğu (BullMQ/Redis):** Ödeme onayı sonrası U-ETDS bildirimi, e-Arşiv fatura, e-posta/SMS gibi dış çağrılar, ödemeyle **aynı DB transaction'ında** bir `outbox` tablosuna yazılır; ayrı worker bunları **retry + dead-letter** ile güvenle gönderir. Dış servis çökse bile bilet kaybolmaz, çift gönderim olmaz. Tüm dış çağrılar idempotent.
- **Saga / telafi (compensation):** "ödeme alındı ama koltuk yazılamadı" gibi nadir durumlar için otomatik iade + alarm.
- **Tutarlılık cron'ları:** süresi dolan hold'ları temizleyen ve "pending" kalmış ödemeleri iyzico'dan sorgulayıp mutabık kılan zamanlı işler.

**B. Eksik kalan rezervasyon akışları**
- **Gidiş-dönüş** tek akışta, **aktarmalı/bağlantılı sefer**, **açık bilet (open ticket)**. [v1.1+]
- **Bilet değişikliği:** tarih/sefer/koltuk değişimi + **fiyat farkı** tahsilatı/iadesi. [v1.1+]
- **Cüzdan / iade bakiyesi:** iptalde paraya iade yerine "bilet bedeli cüzdana" seçeneği. [v1.1+]
- **Grup/aile rezervasyonu:** aynı rezervasyondaki kişiler cinsiyet kuralından muaf yan yana oturabilir. [baştan — kural motoruna gömülü]
- **Ek sefer (ek otobüs):** talep dolunca ikinci araç tanımlama. [v1.1+]

**C. Fiyat, indirim, sadakat**
- Yolcu tipleri (tam/öğrenci/çocuk/65+), **gidiş-dönüş indirimi**, promosyon kodu. [baştan — temel]
- **Fiyat sınıfları / doluluk bazlı fiyat (yield management).** [v1.1+]
- **Sadakat/puan programı.** [v1.1+]

**D. Büyüme: SEO, çoklu dil, dönüşüm**
- **Hat bazlı landing sayfaları** ("İstanbul–Ankara Otobüs Bileti") + **structured data (schema.org)** + sitemap → organik trafiğin ana kaynağı. [baştan — URL/SEO altyapısı]
- **Çoklu dil (TR/EN) + para birimi.** [baştan — i18n altyapısı, içerik v1.1+]
- **Terk edilen sepet / hold geri çağırma**, GA4 funnel, dönüşüm ölçümü. [v1.1+]

**E. Güvenlik & dolandırıcılık (derinleştirme) [baştan]**
- Bot/scalper koruması (hold spam'a kademeli rate-limit, cihaz parmak izi), ödeme fraud sinyalleri, 3DS zorunlu.
- Yetki granülerliği + tam **audit trail** (kim, ne, ne zaman); hassas işlemlerde ikinci onay.

**F. Operasyon**
- **Biniş kontrolü (QR okutma):** peronda/otobüste PNR/QR ile yolcu doğrulama. [v1.1+]
- **Mutabakat raporları:** iyzico settlement vs kendi kaydımız, KDV raporu, acente hakediş. [baştan — finansal doğruluk]
- **Şikâyet/öneri + memnuniyet anketi** modülü. [v1.1+]

**G. Platform kalitesi [baştan]**
- **API: OpenAPI/Swagger + sürümleme** → ileride mobil app & acente API'si sorunsuz bağlanır.
- **Gözlemlenebilirlik:** yapısal log + `trace-id`, Sentry alarm, uptime, iş metrikleri (dönüşüm, doluluk).
- **Erişilebilirlik (WCAG) + Core Web Vitals** performans bütçesi.
- **Zaman dilimi disiplini:** UTC sakla / Europe/Istanbul göster (**Türkiye'de DST yok, sabit UTC+3**), API'de ISO 8601; detay §43.3.
- **Feature flags**, **seed/demo veri**, **felaket kurtarma (DR) tatbikatı**, **KVKK veri saklama + otomatik silme**.

**Kapsam notu:** **[baştan]** işaretliler (outbox, timezone, API tasarımı, SEO/URL altyapısı, audit, temel indirim) mimaride baştan doğru kurulmalı — sonradan eklemek pahalıdır. **[v1.1+]** işaretliler artımlı eklenir. **~4–6 aylık çekirdek tahmini korunur.**

---

## 15. Somut Repo / Monorepo Yapısı

```
otobus-platform/                # Turborepo
├─ apps/
│  ├─ web/      # Next.js — müşteri sitesi (SSR/SEO)
│  ├─ admin/    # Next.js — yönetim paneli (back-office)
│  └─ api/      # NestJS — REST API + arka plan worker
├─ packages/
│  ├─ types/      # paylaşılan TS tipleri (z.infer ile türetilir)
│  ├─ validators/ # paylaşılan Zod şemaları (FE form + BE DTO tek kaynak) — §43.1
│  ├─ ui/         # ortak React bileşenleri (tasarım sistemi)
│  ├─ config/     # eslint, tsconfig, tailwind preset
│  └─ db/         # Prisma şema + migration + seed
├─ docker-compose.yml   # postgres + redis (dev)
├─ .github/workflows/   # CI/CD
└─ turbo.json
```

**NestJS modül haritası** (`apps/api/src/modules`): `auth`, `users`, `customers`, `catalog` (cities/terminals/routes), `buses` (types/layouts), `trips` (+ schedule templates), `inventory` (seats/holds), `pricing`, `booking`, `payment`, `ticketing`, `cancellation`, `notifications`, `uetds`, `invoicing`, `reporting`, `offices`, `agencies`, `cms`, `tracking`. Her modül: `*.controller.ts → *.service.ts → *.repository.ts`, `dto/`, `entities/`. Çapraz kesen: `common/` (guard/interceptor/filter/pipe), `infra/` (redis, queue, mail, sms, iyzico, uetds adapter'ları). **Kural:** iş mantığı yalnız service'te; controller ince; dış servis daima adapter arkasında.

---

## 16. Ana API Uçları (özet)

**Public:** `GET /v1/trips/search` · `GET /v1/trips/:id/seats` · `POST /v1/holds` · `DELETE /v1/holds/:token` · `POST /v1/bookings` · `POST /v1/payments/initiate` · `POST /v1/payments/callback` · `GET /v1/tickets/:pnr` · `POST /v1/tickets/:pnr/cancel` · `GET /v1/content/*`
**Auth:** `/v1/auth/{register,login,refresh,logout}` · `/v1/me` · `/v1/me/bookings`
**Admin (RBAC):** `/v1/admin/{routes,schedules,trips,buses,fares,promos,offices,agencies,cancellations}` · `/v1/admin/reports/*`
**Standartlar:** REST+JSON, **OpenAPI/Swagger**, sürümleme `/v1`, hata formatı **RFC 7807 (problem+json)**, ödeme uçlarında zorunlu **`Idempotency-Key`** başlığı, tüm girişlerde **paylaşılan Zod** doğrulama (`packages/validators`, §43.1).

---

## 17. Durum Makineleri (geçersiz geçiş reddedilir, her geçiş loglanır)

- **Booking:** `draft → pending_payment → paid → ticketed → (changed | cancelled | refunded | expired)`
- **Payment:** `initiated → 3ds_pending → authorized → captured → (failed | refunded | partially_refunded)`
- **Seat (trip_seats):** `available → held → sold → (released | blocked)`
- **Trip:** `scheduled → on_sale → departed → arrived → (cancelled | delayed)`

---

## 18. Koltuk Tutma (Hold) + Cinsiyet Kuralı — Kesin Algoritma

**Hold:** (1) istek: `trip_id` + ≤4 koltuk + cinsiyet. (2) her koltuk için Redis `SET hold:{trip}:{seat} {token} NX EX 600`; biri başarısızsa tümü geri alınır (atomik grup). (3) cinsiyet kuralı doğrula → `seat_holds` DB kaydı. (4) yanıt: token + son geçerlilik zamanı (geri sayım için).
**Finalize (ödeme onayında, tek transaction):** (1) ilgili `trip_seats` için `SELECT … FOR UPDATE`. (2) durum hâlâ `held` ve token eşleşiyor mu? Değilse → otomatik iade + alarm. (3) `status=sold`, cinsiyet işaretle, **komşu koltukların izinli cinsiyetini güncelle**.
**Cinsiyet kuralı (2+1 / 2+2):** koltuklar yan yana "çift"lere ayrılır; tekli koltuk (2+1'deki "1") komşusuz → her cinsiyete açık. Bir çiftte bir koltuk doluysa boş komşu **yalnız aynı cinsiyete** açık. **İstisna:** aynı rezervasyondaki yolcular (aile/grup) cinsiyet farkı gözetmeden yan yana oturur. Koltuk haritası API'si her koltuk için `allowedGender: any|male|female` döndürür; frontend kısıtlar, **backend tekrar doğrular**.
**Uç durumlar:** hold TTL dolması yarışı (finalize'da yeniden kontrol), ödeme sürerken hold uzatma, kısmi hold başarısızlığı, iki kullanıcının aynı çifte eşzamanlı talebi.

---

## 19. Sefer Üretimi: Şablon → Otomatik Sefer

**Schedule template** = hat + otobüs tipi + kalkış saati + haftanın günleri + geçerlilik aralığı + fiyat sınıfı. Bir worker bu şablonlardan ileri tarihli (ör. 60 gün) `trips` ve `trip_seats` koltuk haritalarını otomatik üretir. İstisna günleri (tatil/iptal), tek seferlik **ek sefer**, sezon fiyatı desteklenir. Böylece admin her seferi tek tek girmez.

---

## 20. Veri Standartları

- **Para:** `numeric(12,2)` + uygulamada Decimal (**asla float**); KDV ayrı alan; ticari yuvarlama net tanımlı.
- **PNR:** 6 karakter (harf+rakam, O/0–I/1 gibi belirsizler hariç) + benzersiz indeks + çakışma kontrolü.
- **TCKN:** 11 hane + resmi checksum doğrulaması; yabancı yolcuda pasaport alanı.
- **Telefon:** E.164; **tarih/saat:** DB'de UTC (`timestamptz`), Europe/Istanbul gösterim.

---

## 21. Yetki Matrisi (özet)

| İşlem | Müşteri | Acente | Ofis personeli | Admin | Süper Admin |
|---|:--:|:--:|:--:|:--:|:--:|
| Bilet satın al | ✓ | ✓ | ✓ | ✓ | ✓ |
| Bilet iptal/değişiklik | kendi | acente satışı | ✓ | ✓ | ✓ |
| Sefer/hat/otobüs yönet | – | – | – | ✓ | ✓ |
| Fiyat/kampanya yönet | – | – | – | ✓ | ✓ |
| Raporlar | – | kendi | sınırlı | ✓ | ✓ |
| Kullanıcı/rol yönetimi | – | – | – | sınırlı | ✓ |

Admin/ofis/acente için **2FA**; tüm yönetimsel işlemler `audit_log`'a.

---

## 22. Bildirim Matrisi (olay → kanal)

| Olay | E-posta | SMS | Push (mobil) |
|---|:--:|:--:|:--:|
| Rezervasyon onayı | PDF bilet | PNR | ✓ |
| Kalkış hatırlatma (T‑3s) | – | ✓ | ✓ |
| İptal / iade | ✓ | ✓ | ✓ |
| Sefer iptali / gecikme | ✓ (toplu) | ✓ (toplu) | ✓ |
| Şifre sıfırlama / KVKK rıza | ✓ | – | – |

Ticari içerik **İYS izinli**; transactional bildirim ayrı tutulur.

---

## 23. İptal / İade / Değişiklik Kural Motoru

- Kalkışa **>6 saat:** iptal/değişiklik serbest (politikaya göre %X kesinti **veya** açık bilete çevirme).
- Kalkışa **≤6 saat:** işlem yapılamaz.
- **İade:** orijinal ödeme aracına (iyzico refund) **veya** cüzdana.
- **Değişiklik:** yeni sefer/koltuk + fiyat farkı tahsil/iade.
- Kurallar `pricing_rules`/`settings`'te yapılandırılabilir (kod değişmeden).

---

## 24. Fonksiyonel Olmayan Gereksinimler (NFR) & Kapasite

- **Performans (p95):** sefer arama < 500 ms, koltuk haritası < 300 ms, ödeme başlatma < 1 s.
- **Erişilebilirlik:** %99.9 uptime hedefi.
- **Bayram zirvesi:** stateless API'nin yatay ölçeklenmesi + Redis + PostgreSQL okuma replikası; varsayım eşzamanlı kullanıcı/RPS k6 ile doğrulanır.
- **Önbellek:** arama sonuçları kısa TTL; koltuk haritası satış/hold olayında invalidasyon; CMS içerik CDN'de.

---

## 25. Güvenlik & KVKK — Operasyonel

- **PII loglarda maskeli** (kart, TCKN **asla** loglanmaz); şifreler Argon2/bcrypt; secrets vault/.env (repoda değil).
- **Veri saklama:** mali/bilet kaydı yasal süre korunur; pazarlama izni geri çekilince anonimleştirilir; hesap silme talebinde kişisel veri anonimleştirilir (mali kayıt saklanır).
- **Yedek:** RPO ≤ 24 saat, RTO ≤ birkaç saat hedefi; düzenli **geri yükleme tatbikatı**.

---

## 26. Test Matrisi (kritik senaryolar)

- **Eşzamanlılık:** N paralel istek aynı koltuğa → tek satış; hold TTL dolması; finalize–iptal yarışı.
- **Ödeme:** başarılı / başarısız / 3DS iptal / timeout / iade / kısmi iade / idempotent tekrar.
- **Kural:** cinsiyet (tüm düzen kombinasyonları), 6 saat iptal, fiyat/indirim, fiyat farkı.
- **E2E:** tam satın alma + gidiş-dönüş + bilet sorgu/iptal.
- **Yük:** k6 bayram senaryosu. **Güvenlik:** OWASP Top 10 kontrolü.

---

## 27. Proje Disiplini & "Bitti" Tanımı

- Git: trunk + kısa ömürlü branch + zorunlu PR review; **Conventional Commits**; CI'da lint+test zorunlu; geri alınabilir migration.
- **ADR** (mimari karar kayıtları) `docs/adr/` altında.
- **Definition of Done (her iş):** testler yeşil + doğrulama yapıldı + dokümante edildi + güvenlik/PII gözden geçirildi.
- **Faz kabul kriteri:** staging'de uçtan uca demo + ilgili test matrisinin geçmesi.

---

## 28. Lansman Öncesi Yasal/Hesap Kontrol Listesi (kritik yol)

| Madde | Sahip | Tahmini süre |
|---|---|---|
| iyzico üye iş yeri başvuru + onay | Firma | ~1–3 hafta |
| U-ETDS erişimi (D1/D2 yetki belgesi mevcut olmalı) | Firma | değişken |
| e-Arşiv entegratör + GİB başvurusu | Firma/muhasebe | ~1–2 hafta |
| SMS sağlayıcı + İYS kaydı | Firma | ~1 hafta |
| KVKK VERBİS kaydı + politikalar | Firma/hukuk | ~1–2 hafta |
| Domain + SSL + hosting/veri yeri | Biz/Firma | günler |
| Mesafeli satış / gizlilik / çerez sözleşmeleri | Hukuk | ~1 hafta |

> Bunlar **kritik yoldur**: kod bitse bile bu hesap/onaylar gelmeden sistem canlıya çıkamaz. **Faz 0'da paralel başlatılmalı.**

---

## 29. Sayfa / Ekran Envanteri (Sitemap & Kullanıcı Yolculuğu)

**Müşteri sitesi (web):** Ana sayfa (arama widget + popüler hatlar + kampanya) · Sefer arama sonuçları (filtre: saat/fiyat/otobüs tipi) · **Koltuk seçimi** (interaktif harita + cinsiyet + geri sayım) · Yolcu bilgileri (TCKN/iletişim/fatura) · Ödeme (kart/taksit/3DS + sözleşme onayları) · Onay & e-bilet (PNR/PDF/QR) · Üyelik (kayıt/giriş/şifre sıfırlama) · Hesabım (biletlerim/cüzdan/profil/KVKK izinleri) · Bilet sorgula-iptal · **Hat landing sayfaları (SEO)** · Kurumsal/CMS (hakkımızda, konfor, servis güzergahları, "Yolcum Nerede", SSS, blog, iletişim & ofisler, kariyer, yolcu hakları, sözleşmeler).

**Yönetim paneli (admin):** Dashboard (KPI) · Hatlar · Sefer şablonları · Seferler (+koltuk düzenle/blokla) · Otobüsler · Fiyat/kampanya · Rezervasyon/bilet arama · İptal/iade · Ofis/acente & komisyon · Müşteriler · Kullanıcı/rol · Raporlar · CMS/içerik · Ayarlar · Audit log.

**Mutlu yol:** ana sayfa → arama → sefer → koltuk(lar) → yolcu → ödeme(3DS) → onay/bilet → e-posta+SMS. Her adımda geri dönüş + hold süresi göstergesi.

---

## 30. Veri İlişkileri (ERD özet)

- `route 1—N route_stops`, `route 1—N trips`
- `bus_type 1—N seat_layouts 1—N layout_seats`
- `trip N—1 route`, `trip N—1 bus`, `trip 1—N trip_seats`, `trip 1—N trip_stops`
- `booking 1—N booking_passengers`, `booking_passenger 1—1 trip_seat`
- `booking 1—N payments`, `payment 1—N refunds`, `booking 1—N tickets`
- `customer 1—N bookings`, `customer 1—N customer_consents`
- `office|agency 1—N bookings` (kanal), `agency 1—N agency_commissions`
- `trip 1—N uetds_records`, `booking 1—N invoices`

---

## 31. Üçüncü Parti Servisler & Çevre Değişkenleri (config referansı)

**Servisler:** iyzico (ödeme), Netgsm/İleti Merkezi (SMS), SMTP/SendGrid (e-posta), U-ETDS (bakanlık), e-Arşiv entegratör, Sentry (hata), S3-uyumlu depo (PDF/QR), Cloudflare (CDN/WAF).
**Env (örnek):** `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `IYZICO_{API_KEY,SECRET,BASE_URL}`, `SMS_API_KEY`, `SMTP_*`, `UETDS_{USER,PASS,WSDL}`, `EARSIV_*`, `S3_*`, `SENTRY_DSN`, `APP_BASE_URL`. Hepsi vault/.env — **repoda yok**.

---

## 32. Tahmini Maliyet / Bütçe (gerçekçi mertebe)

> Yaklaşık, Türkiye 2026 koşulları; kesin değil, büyüklük fikri verir.

- **Kurulum (tek seferlik):** geliştirme (asıl "maliyet" zaman), domain, SSL (Let's Encrypt ücretsiz), logo/marka.
- **Aylık işletme:** Hosting (VPS + managed PG + Redis) **~$30–100/ay** (trafiğe göre) · SMS (gönderim adedine bağlı) · e-posta (başta ücretsiz katman) · e-Arşiv entegratör (abonelik) · Cloudflare/Sentry (başta ücretsiz katman).
- **İşlem başına:** **iyzico komisyonu** (oran + sabit, sözleşmeye göre) → birim ekonomiyi etkiler, fiyata yansır.
> En büyük gider para değil **zaman**: solo+AI ile ~4–6 ay. Komisyon/SMS gibi değişken giderler iş modeline işlenmeli.

---

## 33. Risk Kaydı (register)

| Risk | Olasılık | Etki | Azaltım |
|---|---|---|---|
| Çift koltuk satışı | Orta | Çok yüksek | Redis kilit + `FOR UPDATE` + unique kısıt + eşzamanlılık testi |
| Ödeme tutarsızlığı | Düşük | Çok yüksek | Outbox + saga telafi + idempotency + mutabakat cron |
| Bayram yük zirvesi | Yüksek | Yüksek | Yatay ölçek + cache + read replica + erken k6 |
| Yasal hesap gecikmesi | Orta | Yüksek | Faz 0'da paralel başlat (kritik yol) |
| KVKK ihlali | Düşük | Çok yüksek | Veri minimizasyonu + maskeleme + VERBİS + rıza yönetimi |
| Scalper/bot | Orta | Orta | Rate-limit + CAPTCHA + hold süresi + fraud sinyali |
| Kapsam kayması | Yüksek | Orta | Fazlama + [baştan]/[v1.1+] + Definition of Done |

---

## 34. İş Metrikleri / KPI Panosu

Dönüşüm oranı (arama→bilet), doluluk/yük faktörü, ortalama bilet fiyatı, kanal dağılımı (web/gişe/acente), iptal-iade oranı, terk edilen sepet oranı, günlük gelir, en çok satan hatlar, hold→satış dönüşümü.

---

## 35. Mobil Uygulama Stratejisi (sonraki sürüm)

**React Native (Expo)** ile iOS+Android tek kod tabanı; mevcut API ve `packages/types` yeniden kullanılır. Push bildirim (FCM/APNs), mağaza süreçleri (Apple/Google hesabı + inceleme), derin bağlantı, mobil 3DS. Web v1 stabilize olunca başlanır.

---

## 36. Bakım, Destek & İşletme (canlı sonrası)

Sürüm yönetimi (semver + changelog), hata önceliklendirme (P1–P4), temel destek/on-call kanalı, düzenli bağımlılık & güvenlik güncellemeleri, yedek tatbikatı, performans gözden geçirme, **sezon öncesi (bayram) hazırlık kontrol listesi**.

---

## 37. Terim Sözlüğü (ekip ortak dili)

PNR · hat (route) · sefer (trip) · durak/peron · açık bilet · hold (koltuk tutma) · cinsiyet kuralı · U-ETDS · e-Arşiv · İYS · VERBİS · KVKK · 3DS · taksit · mutabakat (settlement) · doluluk/yük faktörü · kanal (web/gişe/acente).

---

## 38. Uygulama-Hazır Blueprint (kod seviyesi ekler)

### 38.1 Örnek Prisma Şeması (kritik tablolar)
```prisma
model Trip {
  id          String     @id @default(cuid())
  routeId     String
  busId       String
  departureAt DateTime   // UTC
  status      TripStatus @default(scheduled)
  currency    String     @default("TRY")
  seats       TripSeat[]
  @@index([routeId, departureAt])
}

model TripSeat {
  id          String     @id @default(cuid())
  tripId      String
  seatNo      String
  status      SeatStatus @default(available)
  gender      SeatGender @default(empty)
  passengerId String?
  @@unique([tripId, seatNo])   // çift satış imkânsız
  @@index([tripId, status])
}

model Booking {
  id          String        @id @default(cuid())
  pnr         String        @unique
  customerId  String?
  channel     Channel
  status      BookingStatus @default(draft)
  totalAmount Decimal       @db.Decimal(12,2)
  currency    String
  createdAt   DateTime      @default(now())
}

model Payment {
  id             String        @id @default(cuid())
  bookingId      String
  provider       String        @default("iyzico")
  providerRef    String?
  amount         Decimal       @db.Decimal(12,2)
  installment    Int           @default(1)
  status         PaymentStatus @default(initiated)
  maskedCard     String?       // PAN ASLA saklanmaz
  idempotencyKey String        @unique
}

model SeatHold {
  id        String   @id @default(cuid())
  tripId    String
  seatNo    String
  holdToken String
  expiresAt DateTime
  @@unique([tripId, seatNo])
  @@index([expiresAt])
}
// enum: TripStatus, SeatStatus(available|held|sold|blocked|released),
//       SeatGender(empty|male|female), Channel(web|office|agency),
//       BookingStatus, PaymentStatus
```

### 38.2 Koltuk Hold — Pseudocode
```
function holdSeats(tripId, seats[], genders[], holdToken):
  assert seats.length <= 4
  acquired = []
  try:
    for (seat, gender) in zip(seats, genders):
      ok = redis.set("hold:{tripId}:{seat}", holdToken, NX, EX=600)
      if not ok: throw SeatUnavailable(seat)
      acquired.push(seat)
      if not genderRuleAllows(tripId, seat, gender, holdToken):
        throw GenderRuleViolation(seat)
    db.seatHolds.createMany(tripId, seats, holdToken, expiresAt=now+600s)
    return { holdToken, expiresAt }
  catch e:
    for s in acquired: redis.del("hold:{tripId}:{s}")   // grubu geri al
    throw e
// genderRuleAllows: koltuğun çift komşusunu bul; komşu sold/held ve
// cinsiyeti farklı ve aynı holdToken/rezervasyon değilse -> reddet.
```

### 38.3 iyzico Entegrasyon Akışı (API sırası)
1. `GET /payments/bin?bin=` → taksit seçenekleri (iyzico `installmentInfo`).
2. `POST /payments/initiate` → iyzico **threedsInitialize** (veya Checkout Form) → banka 3DS sayfasına yönlendir.
3. Banka 3DS → `POST /payments/callback` → **threedsVerify** → sonuç.
4. Başarılıysa finalize transaction (Bölüm 18); başarısızsa hold serbest.
5. İade: iyzico **refund** (`paymentTransactionId`) → `refunds` kaydı.
> Saklanan: `paymentId`, `conversationId`(=idempotencyKey), `maskedCard`, `installment`, durum. **PAN asla saklanmaz.**

### 38.4 U-ETDS & e-Arşiv Alan Eşlemesi
- **U-ETDS:** ad, soyad, TCKN/pasaport, telefon, koltuk no, biniş-iniş ili, sefer no/plaka, kalkış tarihi. Satış + iptal/değişiklikte güncelleme. Outbox + retry ile güvenli gönderim.
- **e-Arşiv/e-bilet:** alıcı bilgisi, tutar, KDV, sefer/bilet bilgisi, tarih → entegratör API; sonuç `invoices` (durum + UUID/numara).

### 38.5 İndeks & Önbellek Stratejisi
- **İndeksler:** `trip(routeId, departureAt)`, `trip_seat(tripId, status)`, `booking(pnr)`, `payment(idempotencyKey)`, `seat_hold(expiresAt)`.
- **Cache:** arama sonuçları `search:{from}:{to}:{date}` TTL 60–120 sn; koltuk haritası satış/hold olayında **event ile invalidasyon**; CMS/hat sayfaları CDN.

### 38.6 Örnek API İstek/Yanıt
```json
// POST /v1/holds — istek
{ "tripId":"trp_123", "seats":[{"no":"5","gender":"female"},{"no":"6","gender":"female"}] }
// yanıt
{ "holdToken":"hld_abc", "expiresAt":"2026-06-01T10:40:00Z" }
// hata (RFC 7807)
{ "type":"/errors/seat-unavailable", "title":"Koltuk müsait değil", "status":409, "seat":"6" }
```

### 38.7 Anahtar Ekran — Koltuk Haritası Wireframe (2+1)
```
   ┌──────── ÖN / ŞOFÖR ────────┐
   │ [01]        [03][04]        │   [ ] boş    [M] erkek
   │ [02]        [05][06]        │   [K] kadın  [X] uygun değil
   │ [07]        [09][10]        │
   │  ...                        │
   └─────────────────────────────┘
   Seçili: 05, 06   Süre: 09:58   [ Devam Et ]
```

### 38.8 CI/CD + Docker (taslak)
```yaml
# .github/workflows/ci.yml (özet)
on: [push, pull_request]
jobs:
  build: { steps: [checkout, setup-node, pnpm i, pnpm lint, pnpm test, pnpm build] }
  deploy: { needs: build, if: branch==main, steps: [docker build/push, prisma migrate, deploy] }
```
```yaml
# docker-compose.yml (dev)
services:
  db:    { image: postgres:16, ports: ["5432:5432"] }
  redis: { image: redis:7,     ports: ["6379:6379"] }
```

### 38.9 Tehdit Modeli (STRIDE özet)
Spoofing → güçlü auth + 2FA · Tampering → imza/validasyon/TLS · Repudiation → audit log · Info disclosure → şifreleme/maskeleme/RBAC · DoS → rate-limit/WAF/ölçek · Elevation → en az ayrıcalık + RBAC testleri.

### 38.10 Veri Saklama Takvimi
| Veri | Saklama | Sonra |
|---|---|---|
| Mali/bilet kaydı | yasal süre (ör. 10 yıl) | arşiv |
| Kişisel profil | hesap aktif + talebe kadar | silme/anonimleştirme |
| Pazarlama izni | izin sürdükçe | geri çekilince durdur |
| Log (PII'siz) | 30–90 gün | rotate/sil |

### 38.11 Kabul Senaryosu (Gherkin örneği)
```gherkin
Senaryo: Kadın yolcu, dolu erkek koltuğunun yanına oturamaz
  Diyelim ki 2+1 düzende 05 koltuğu erkek olarak satılmış
  Olduğunda kullanıcı 06 koltuğunu kadın için seçer
  O zaman sistem cinsiyet kuralı ihlali döndürür ve hold reddedilir
```

---

## 39. Tasarım Sistemi & Tüm Ekran Wireframe'leri

**Tasarım sistemi (`packages/ui`):**
- **Renk:** birincil (kurumsal — logodan türetilir), ikincil, başarı/uyarı/hata, nötr griler → CSS değişkeni/token. (Gerçek renkler logo gelince netleşir.)
- **Tipografi:** başlık+gövde fontu (ör. Inter), ölçek h1–h6/body/caption. **Spacing:** 4px tabanlı (4/8/12/16/24/32). Radius + gölge token'ları.
- **Breakpoint:** mobile <640 · tablet 768 · desktop 1024 · wide 1280.
- **Bileşen envanteri:** Button (primary/secondary/ghost), Input/Select/DatePicker, CityAutocomplete, Card, Modal/Drawer, Toast, **Stepper** (rezervasyon adımları), **SeatMap**, TripCard, PriceTag, **CountdownTimer**, Badge (cinsiyet/durum), Table (admin), Tabs, Pagination, FormField+error.
- **Erişilebilirlik:** kontrast AA, klavye navigasyonu, focus ring, ARIA; SeatMap için ekran okuyucu etiketleri.
- **Durum tasarımı:** her ekranda loading skeleton + empty state + error state.

**Wireframe'ler (ASCII):**

*Ana sayfa*
```
┌───────────────────────────────────────────────┐
│ LOGO            Seferler  Kurumsal  Giriş/Üye   │
├───────────────────────────────────────────────┤
│  ┌─ Bilet Ara ───────────────────────────────┐ │
│  │ Nereden▼  Nereye▼  Tarih📅  Yolcu▼         │ │
│  │ (•)Tek Yön ( )Gidiş-Dönüş        [ ARA ]   │ │
│  └────────────────────────────────────────────┘ │
│  Popüler Hatlar · Kampanyalar · Konfor · Mobil  │
└───────────────────────────────────────────────┘
```
*Arama sonuçları*
```
┌─────────────────────────────────────────────────┐
│ İstanbul → Ankara · 12 Haz · 2 yolcu  [Değiştir]  │
├─ Filtre ────┬────────────────────────────────────┤
│ Saat        │ 09:00  6s  2+1  450₺        [Seç]   │
│ Fiyat       │ 11:30  6s  2+1  480₺        [Seç]   │
│ Otobüs tipi │ 14:00  6s  2+2  420₺        [Seç]   │
│ Peron       │ ...                                 │
└─────────────┴────────────────────────────────────┘
```
*Koltuk seçimi (Adım 2/4)*
```
┌ Adım 2/4: Koltuk ──────────────────── ⏱ 09:58 ──┐
│ [koltuk haritası — bkz. 38.7]  │ Seçili: 05,06    │
│ [ ]boş [M]erkek [K]kadın [X]    │ Tutar: 900₺      │
│                                 │ [ Devam ]        │
└─────────────────────────────────┴──────────────────┘
```
*Yolcu bilgileri (Adım 3/4)*
```
┌ Adım 3/4: Yolcu ───────────────────── ⏱ 08:30 ──┐
│ 05 │ Ad Soyad[___] TCKN[___] Cinsiyet (•)K ( )E  │
│ 06 │ Ad Soyad[___] TCKN[___] Cinsiyet (•)K ( )E  │
│ İletişim: Tel[___]  E-posta[___]                 │
│ Fatura: ( )Bireysel ( )Kurumsal                  │
│ [✓] Mesafeli satış sözleşmesini okudum [Ödemeye] │
└──────────────────────────────────────────────────┘
```
*Ödeme (Adım 4/4)*
```
┌ Adım 4/4: Ödeme ───────────────────── ⏱ 06:10 ──┐
│ Kart No[________] AA/YY[__] CVV[__]              │
│ Taksit: (•)Tek ( )2 ( )3 ( )6                    │
│ Özet: 2 koltuk · 900₺      [ 3D Secure ile Öde ] │
└──────────────────────────────────────────────────┘
```
*Onay & e-bilet*
```
┌ Biletiniz Hazır 🎫 ──────────────────────────────┐
│ PNR: ABC123  İstanbul→Ankara 12 Haz 09:00 · 05,06│
│ [QR]   [PDF indir]  [E-posta gönder]             │
└──────────────────────────────────────────────────┘
```
*Hesabım*
```
┌ Hesabım ──┬──────────────────────────────────────┐
│ Biletlerim│ Aktif: PNR ABC123 · 12 Haz  [Detay]   │
│ Cüzdan    │        [İptal] [Değiştir]             │
│ Profil    │ Geçmiş biletler ...                   │
│ İzinler   │                                       │
└───────────┴───────────────────────────────────────┘
```
*Bilet sorgula · Admin dashboard*
```
┌ Bilet Sorgula ──────────────┐  ┌ Admin Dashboard ─────────────┐
│ PNR[____] Soyad[____][Sorgu]│  │ Satış 124·Ciro 56.000₺·%72   │
└─────────────────────────────┘  │ [Sefer Ekle][Rapor] + tablo  │
                                  └──────────────────────────────┘
```

---

## 40. Daha Derin Örnek Kod (NestJS + Prisma)

*Modül iskeleti*
```ts
// inventory/inventory.module.ts
@Module({
  imports: [RedisModule, PrismaModule],
  controllers: [HoldsController],
  providers: [SeatMapService, HoldService, GenderRuleService, SeatRepository],
  exports: [HoldService, SeatMapService],
})
export class InventoryModule {}
```
*HoldService — koltuk tutma*
```ts
@Injectable()
export class HoldService {
  constructor(private redis: RedisService, private prisma: PrismaService,
              private gender: GenderRuleService) {}

  async hold(tripId: string, picks: SeatPick[]): Promise<HoldResult> {
    if (picks.length < 1 || picks.length > 4)
      throw new BadRequestException('1-4 koltuk seçilebilir');
    const token = randomToken();
    const acquired: string[] = [];
    try {
      for (const p of picks) {
        const ok = await this.redis.set(`hold:${tripId}:${p.no}`, token, 'NX', 'EX', 600);
        if (!ok) throw new ConflictException(`Koltuk ${p.no} müsait değil`);
        acquired.push(p.no);
        await this.gender.assertAllowed(tripId, p.no, p.gender, token);
      }
      const expiresAt = new Date(Date.now() + 600_000);
      await this.prisma.seatHold.createMany({
        data: picks.map(p => ({ tripId, seatNo: p.no, holdToken: token, expiresAt })),
      });
      return { holdToken: token, expiresAt };
    } catch (e) {
      await Promise.all(acquired.map(no => this.redis.del(`hold:${tripId}:${no}`)));
      throw e;
    }
  }
}
```
*Finalize — transaction + satır kilidi*
```ts
async finalize(tripId: string, picks: SeatPick[], token: string, bookingId: string) {
  return this.prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw`
      SELECT "seatNo","status" FROM "TripSeat"
      WHERE "tripId"=${tripId}
        AND "seatNo" IN (${Prisma.join(picks.map(p => p.no))}) FOR UPDATE`;
    for (const r of rows as any[])
      if (r.status !== 'held')
        throw new ConflictException(`Koltuk ${r.seatNo} artık müsait değil`);
    for (const p of picks)
      await tx.tripSeat.update({
        where: { tripId_seatNo: { tripId, seatNo: p.no } },
        data: { status: 'sold', gender: p.gender, passengerId: p.passengerId },
      });
    // outbox: ödemeyle aynı transaction'da -> güvenilir yan etki
    await tx.outbox.create({ data: { type: 'TICKET_ISSUED', payload: { bookingId } } });
  });
}
```
*GenderRuleService — cinsiyet kuralı*
```ts
assertAllowed(tripId, seatNo, gender, token) {
  const neighbor = this.pairNeighbor(seatNo);   // 2+1/2+2 düzen haritasından
  if (!neighbor) return;                          // tekli koltuk -> serbest
  const ns = this.getSeat(tripId, neighbor);
  if (ns.status === 'available') return;
  if (ns.holdToken === token) return;             // aynı rezervasyon -> muaf (aile)
  if (ns.gender !== gender)
    throw new ConflictException('Cinsiyet kuralı: yan koltuk farklı cinsiyet');
}
```
> Tüm Prisma modelleri Bölüm 4 (liste) + 38.1 (örnek tanım) ile birlikte tam referanstır.

---

## 41. Yasal Metin Taslakları

> **Uyarı:** Bunlar yalnızca **taslaktır**; yayından önce bir avukat/uyum danışmanı onaylamalıdır. `[ ]` = yer tutucu.

**KVKK Aydınlatma Metni (özet taslak)**
- **Veri sorumlusu:** [Firma ünvanı, adres, VKN].
- **İşlenen veriler:** kimlik (ad/soyad/TCKN), iletişim (tel/e-posta), işlem (bilet/koltuk/ödeme — maskeli), seyahat verisi.
- **Amaç:** bilet satışı, yasal yükümlülük (**U-ETDS**), faturalandırma, müşteri ilişkileri, (izinliyse) pazarlama.
- **Hukuki sebep:** sözleşmenin ifası, hukuki yükümlülük, açık rıza (pazarlama).
- **Aktarım:** ödeme kuruluşu (iyzico), SMS/e-posta sağlayıcı, U-ETDS, e-Arşiv entegratör, yetkili kamu kurumları.
- **Saklama:** yasal süreler (Bölüm 38.10). **Haklar:** KVKK m.11 → [başvuru kanalı].

**Açık Rıza (pazarlama):** "Tarafıma ticari elektronik ileti (SMS/e-posta) gönderilmesine ve verilerimin pazarlama amacıyla işlenmesine onay veriyorum." → İYS'ye kaydedilir, her an geri çekilebilir.

**Mesafeli Satış Sözleşmesi (başlıklar):** taraflar · konu (otobüs bileti) · sefer/fiyat bilgisi · ödeme şekli · ifa · **cayma hakkı istisnası** (belirli tarihli yolcu taşıma hizmetinde cayma hakkı yoktur — Mesafeli Sözleşmeler Yönetmeliği) · **iptal/değişiklik (kalkışa 6 saat kala işlem yok)** · uyuşmazlık/tüketici hakem heyeti.

**Çerez Politikası:** zorunlu/işlevsel/analitik/pazarlama kategorileri · çerez banner ile onay · GA4 yalnız onayla çalışır.

**Gizlilik Politikası (başlıklar):** toplanan veri · kullanım · üçüncü taraflar · güvenlik önlemleri · çerezler · iletişim.

**U-ETDS Süreç Detayı (operasyon):** firma D1/D2 yetki belgesiyle U-ETDS'ye tanımlı; servis kullanıcı/şifre alınır → her satışta yolcu manifestosu (38.4 alanları) kalkıştan önce bildirilir → iptal/değişiklikte güncellenir → outbox+retry, başarısızlık alarmı, admin'de manuel düzeltme ekranı.

---

## 42. İlk Somut Adımlar (onay sonrası)

1. Monorepo + Docker Compose (Postgres+Redis) + temel CI iskeleti.
2. Prisma şema v1 (katalog + sefer + koltuk + booking çekirdeği) ve ilk migration.
3. Auth (kayıt/giriş/rol) + tasarım sistemi (Tailwind + bileşen kütüphanesi).
4. Public sefer arama + sonuç listesi (Faz 1 başlangıcı).

---

## 43. Mühendislik Standartları (kritik teknik kararlar — BAĞLAYICI)

> Sıfırdan başlarken teknik borcu önlemek için bağlayıcı kurallar. Hem insan hem AI geliştiriciler uyar.

### 43.1 Paylaşılan Zod Şemaları & Validasyon (DRY)
- `packages/validators` paketinde tüm girdi şemaları **Zod** ile **tek kez** tanımlanır (bilet arama, yolcu bilgisi, hold isteği, auth formları...).
- **Frontend (Next.js):** `react-hook-form` + `@hookform/resolvers/zod` ile aynı şema form doğrulamada.
- **Backend (NestJS):** özel **`ZodValidationPipe`** (veya `nestjs-zod`) ile aynı şema DTO doğrulamasında.
- **Tek standart: class-validator değil, Zod** (karışık kullanılmaz). TS tipleri `z.infer<typeof Schema>` ile türetilir, `packages/types` ile uyumlu.
- Sonuç: şema değişince FE+BE tek yerden güncellenir, drift olmaz.

### 43.2 Dış Servis İzolasyonu — Anti-Corruption Layer (ACL)
- U-ETDS (SOAP/WSDL) ve e-Arşiv/e-Bilet (XML/entegratör) gibi "çirkin" protokoller **iç koda sızmaz**.
- `apps/api/src/infra/uetds` ve `infra/invoicing` adaptörleri: temiz TS nesnesi ↔ dış XML/SOAP çevirisi yapar; hataları **standart NestJS exception**'larına dönüştürür.
- Satış/bilet modülleri yalnız adapter arayüzünü (port/interface) tanır. Entegratör değişirse **sadece adapter** değişir.
- Tüm çağrılar §14.A outbox + retry üzerinden; testte **mock adapter** ile dış servise bağımlı kalınmaz.

### 43.3 Zaman Dilimi & Saat Disiplini
- **Türkiye'de yaz saati (DST) yoktur; sabit UTC+3 (TRT).** Yine de çoklu lokasyon/yabancı kullanıcı için disiplin şart.
- **DB:** tüm tarih alanları **UTC** (`timestamptz`), tavizsiz.
- **API:** tarih daima **ISO 8601 / Z** (`2026-06-01T12:00:00.000Z`).
- **UI:** tarih tarayıcı saatine göre DEĞİL, `date-fns-tz` (veya `dayjs/timezone`) ile **Europe/Istanbul zorlanarak** gösterilir. (Aksi halde Almanya'daki kullanıcı kalkış saatini kaymış görür.)

### 43.4 Idempotency (Mükerrer İstek) Mekanizması
- Frontend her kritik POST (ödeme, rezervasyon) için **UUIDv4 `Idempotency-Key`** üretip header'a koyar.
- NestJS **`IdempotencyInterceptor`:** anahtarı Redis'e `SET key processing NX EX 10` ile yazar.
  - İşlem **sürerken** aynı anahtarla ikinci istek → hızlıca reddedilir ("İşleminiz devam ediyor").
  - İşlem bitince **sonuç Redis'te cache'lenir**; mükerrer istek aynı sonucu alır (çift çekim yok).
- **Dayanıklılık:** Redis düşse bile `payments.idempotencyKey @unique` (DB) son savunma hattıdır.

### 43.5 Next.js SEO & Dinamik Route Stratejisi
- **ISR:** en çok aranan ~50 hat sayfası `static` build + `revalidate: 3600` (saatlik arka plan güncelleme).
- **JSON-LD (schema.org `BusTrip`/`Trip`):** sefer saatleri ve **fiyat aralığı** ("...₺'den başlayan") yapılandırılmış veri → Google zengin sonuç.
- **Uyarı:** JSON-LD'de canlı koltuk fiyatı DEĞİL, **aralık** verilir; gerçek müsaitlik/fiyat sayfa içinde taze çekilir (bayat fiyat göstermemek için).
- Sitemap + canonical + hreflang (TR/EN) ile tamamlanır.

---

## 44. Faz 0 — Uygulama Planı (Monorepo & DB Kurulumu)

**Hedef:** çalışan iskelet. Sonunda `pnpm dev` ile API+web+admin ayağa kalkar, `pnpm test`/`lint`/`build` yeşil, migration + seed uygulanır. **Bu faz yalnız iskelet kurar; iş kuralları sonraki fazlarda.**

**0.1 Repo & araç zinciri:** pnpm + Turborepo init (`pnpm-workspace.yaml`, `turbo.json`); kök `tsconfig.base.json`, ESLint+Prettier (`packages/config`), `.editorconfig`, `.gitignore`, `.env.example`; Git init + Conventional Commits + Husky + lint-staged + commitlint.

**0.2 Paketler (stub):** `packages/config`, `packages/types`, `packages/validators` (Zod; `searchSchema`, `passengerSchema`, auth şemaları), `packages/db` (Prisma), `packages/ui` (Tailwind preset + Button/Input stub).

**0.3 Docker (dev altyapı):** `docker-compose.yml` → `postgres:16` + `redis:7` (volume + healthcheck), `.env` bağlantısı.

**0.4 Veritabanı şema v1 (Prisma):** çekirdek tablolar — `User/Role/RefreshToken`, `City/Terminal/Route/RouteStop`, `BusType/SeatLayout/LayoutSeat/Bus`, `Trip/TripStop/TripSeat`, `SeatHold`, `Booking/BookingPassenger`, `Payment`, `Outbox`, `AuditLog`, `Setting`. Kısıtlar: `@@unique([tripId,seatNo])`, `payment.idempotencyKey @unique`, indeksler (§38.5). İlk migration + `seed.ts` (örnek şehir/hat/otobüs/sefer + admin kullanıcı).

**0.5 apps/api (NestJS):** bootstrap, `/v1` global prefix, `helmet`, CORS; `ConfigModule` (env Zod ile doğrulanır), `PrismaModule`, `RedisModule`; global `ZodValidationPipe` + `HttpExceptionFilter`(RFC 7807) + `LoggingInterceptor`(trace-id) + `IdempotencyInterceptor` iskeleti; Swagger `/v1/docs`; `GET /v1/health` (db+redis ping).

**0.6 Auth (temel):** `POST /v1/auth/{register,login,refresh,logout}`, argon2 hash, JWT access+refresh (httpOnly cookie), Role guard, `GET /v1/me`.

**0.7 apps/web + apps/admin (Next.js App Router):** Tailwind + `packages/ui`; ana sayfa iskeleti, admin login iskeleti; API client (fetch wrapper + Zod parse).

**0.8 CI/CD:** GitHub Actions → install → lint → typecheck → test → build; `prisma migrate diff` kontrolü (deploy sonra).

**Faz 0 Bitti Tanımı (DoD):**
- `docker compose up` → db+redis ayakta; `pnpm db:migrate && pnpm db:seed` çalışır.
- `pnpm dev` → API `:3001/v1/health` 200, web `:3000`, admin `:3002` açılır.
- Kayıt/giriş çalışır; korunan uç token ister.
- `pnpm lint && pnpm test && pnpm build` ve CI yeşil; Swagger erişilir; hata yanıtları RFC 7807.

---

## 46. REVİZE FAZ 3 (dış hesapsız, stub adaptörler) + FAZ 4 (Tasarım/UX)

**Bağlam:** iyzico (ödeme), SMS, U-ETDS, e-Arşiv → **müşteri adına hesap/başvuru** gerektirir; şimdi YAPILMAYACAK. Hepsi **port (interface) + stub adaptör** ile kurulur: tam akış bugün uçtan uca çalışır; gerçek sağlayıcı gelince **yalnız adaptör** değişir, iş mantığı sabit (§43.2 ACL + §14.A Outbox). Mevcut: Faz 0+1+2 canlı (hold/cinsiyet/booking/PNR + stub `confirm`). Faz 2'deki `confirm` → ödeme soyutlamasına taşınır. **E-bilet PDF/QR hesap gerektirmez → GERÇEK yapılır.**

**3A — Ödeme soyutlaması (stub):** `apps/api/src/payment/` → `PaymentProvider` portu (`initiate/verify/refund`) + `StubPaymentProvider` (otomatik başarı), `PAYMENT_PROVIDER=stub`. Akış: createBooking(PENDING_PAYMENT) → `POST /v1/payments/initiate {bookingId}` (Idempotency-Key) → stub success → finalize (HELD→SOLD + TICKETED). `payments` tablosu; PAN asla tutulmaz. İleride `IyzicoPaymentProvider` aynı portu uygular. Web'de "TEST ÖDEME" ekranı.

**3B — E-bilet PDF + QR (GERÇEK):** `apps/api/src/ticketing/` → `pdf-lib` + `qrcode`; `tickets` tablosu; dev'de yerel `storage/`; `GET /v1/tickets/:pnr/pdf`. Web'de "PDF indir" + QR.

**3C — Bildirim (e-posta/SMS) stub + Outbox:** `MailPort`+`SmsPort` + `Console*Adapter` (`notifications_log`). Booking finalize transaction'ında `outbox` kaydı. **Worker** (BullMQ/Redis veya `@nestjs/schedule` polling) → retry+dead-letter → stub adaptörleri çağırır (idempotent).

**3D — U-ETDS + e-Arşiv stub:** `UetdsPort`+`InvoicePort` + stub adaptör (`uetds_records`/`invoices`'a durum), Outbox ile tetiklenir; admin'de durum rozeti.

**3E — İptal/İade + Hesabım:** kural motoru (§23): >6 saat iptal/iade(stub)/cüzdan; ≤6 saat engel. `POST /v1/bookings/:pnr/cancel`. Web: kayıt/giriş, **Biletlerim** (`GET /v1/me/bookings`), bilet sorgu (PNR+soyad).

**FAZ 4 — Tasarım Sistemi & UX:** `@otobus/ui` genişlet (şu an Button/Input): Select/DatePicker/CityAutocomplete/Card/Modal/Toast/**Stepper**/**SeatMap**(otobüs şekli)/TripCard/PriceTag/CountdownTimer/Badge/Table/Tabs/Pagination/Skeleton/Empty/Error (§39). Token'lar (marka/logo müşteriden, şimdilik placeholder; Inter; spacing/radius/breakpoint). Sayfa cilası + **CMS** (hakkımızda/konfor/SSS/iletişim/ofisler + sözleşmeler §41) + çerez banner. Loading/empty/error; responsive; **a11y (WCAG AA)**; SEO (§43.5: hat landing + JSON-LD + sitemap + ISR; **Türkiye'de DST yok**).

**DoD:** admin sefer → web ara → koltuk seç (cinsiyet+geri sayım) → yolcu → **stub ödeme** → PNR → **PDF bilet** → bilet sorgu; Outbox worker stub mail/sms/uetds/fatura üretir; iptal kuralı; typecheck/lint/build yeşil.

**Dış hesap gelince (değiştir-tak):** iyzico/SMTP/Netgsm/U-ETDS/e-Arşiv → ilgili gerçek adaptör + `.env`; iş mantığı aynı.

---

> **Not:** Bu dosya proje kök dizinindeki ortak plandır. Hem geliştiriciler hem de farklı AI araçları bu planı kaynak alarak ilerleyebilir. Değişiklikler bu dosyaya işlenmelidir.
