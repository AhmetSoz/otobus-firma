import { createApiClient } from '@otobus/api-client';

const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

// Access token bellekte tutulur (XSS riskine karşı localStorage yok).
// Sayfa tam yenilendiğinde kaybolur; refresh_token cookie ile yeniden alınabilir (sonraki iyileştirme).
let accessToken: string | null = null;
export function setAccessToken(token: string | null): void {
  accessToken = token;
}
export function getAccessToken(): string | null {
  return accessToken;
}

/** Yönetim paneli için API istemcisi (Bearer token bellekten). */
export const api = createApiClient({ baseUrl, getToken: () => accessToken });
