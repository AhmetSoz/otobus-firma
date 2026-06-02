import { describe, it, expect } from 'vitest';
import { isValidTckn, tripSearchSchema, holdRequestSchema } from './index';

describe('isValidTckn', () => {
  it('geçersiz değerleri reddeder', () => {
    expect(isValidTckn('12345678901')).toBe(false);
    expect(isValidTckn('00000000000')).toBe(false);
    expect(isValidTckn('123')).toBe(false);
  });

  it('geçerli bir örneği kabul eder', () => {
    expect(isValidTckn('10000000146')).toBe(true);
  });
});

describe('tripSearchSchema', () => {
  it('yolcu varsayılanını 1 yapar ve tarihi doğrular', () => {
    const r = tripSearchSchema.parse({ from: 'istanbul', to: 'ankara', date: '2026-06-12' });
    expect(r.passengers).toBe(1);
  });

  it('hatalı tarih formatını reddeder', () => {
    expect(() => tripSearchSchema.parse({ from: 'a', to: 'b', date: '12-06-2026' })).toThrow();
  });
});

describe('holdRequestSchema', () => {
  it('4 koltuktan fazlasını reddeder', () => {
    const seats = Array.from({ length: 5 }, (_, i) => ({ no: String(i + 1), gender: 'male' as const }));
    expect(() => holdRequestSchema.parse({ tripId: 't1', seats })).toThrow();
  });
});
