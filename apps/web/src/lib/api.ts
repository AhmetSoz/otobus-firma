import { createApiClient } from '@otobus/api-client';

const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

/** Müşteri sitesi için API istemcisi (public uçlar). */
export const api = createApiClient({ baseUrl });
