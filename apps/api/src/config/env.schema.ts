import { z } from 'zod';

/** Ortam değişkenleri şeması (§43.1 — Zod). Açılışta doğrulanır; hata varsa uygulama başlamaz. */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(1),
  JWT_REFRESH_SECRET: z.string().min(1),
  JWT_ACCESS_TTL: z.coerce.number().default(900),
  JWT_REFRESH_TTL: z.coerce.number().default(1209600),
  CORS_ORIGINS: z.string().default(''),
  APP_BASE_URL: z.string().default('http://localhost:3000'),
  PAYMENT_PROVIDER: z.enum(['stub', 'iyzico']).default('stub'),
});

export type Env = z.infer<typeof envSchema>;
