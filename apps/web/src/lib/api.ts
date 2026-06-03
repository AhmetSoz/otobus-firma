import { createApiClient } from '@otobus/api-client';

const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
  // Müşteri tarafında kolaylık için sayfa yenilemelerinde kaybolmaması için sessionStorage'a da yazabiliriz
  if (typeof window !== 'undefined') {
    if (token) window.sessionStorage.setItem('web_token', token);
    else window.sessionStorage.removeItem('web_token');
  }
}

export function getAccessToken(): string | null {
  if (!accessToken && typeof window !== 'undefined') {
    accessToken = window.sessionStorage.getItem('web_token');
  }
  return accessToken;
}

/** Müşteri sitesi için API istemcisi (auth ve public uçlar). */
export const api = createApiClient({ 
  baseUrl, 
  getToken: () => getAccessToken() 
});
