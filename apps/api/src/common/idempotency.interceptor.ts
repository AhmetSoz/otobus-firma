import {
  CallHandler,
  ConflictException,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { Request } from 'express';
import { RedisService } from '../infra/redis/redis.service';

/**
 * §43.4 — Idempotency. Kritik POST'larda 'Idempotency-Key' başlığı:
 * - işlem sürerken aynı anahtar -> 409 ("devam ediyor")
 * - bitince sonuç Redis'te cache'lenir -> mükerrer istek aynı sonucu alır
 * NOT: İskelet. Üretimde DB unique (payments.idempotencyKey) son savunma hattıdır.
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(private readonly redis: RedisService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const req = context.switchToHttp().getRequest<Request>();
    const key = req.header('Idempotency-Key');
    if (!key) return next.handle();

    const redisKey = `idem:${key}`;
    const acquired = await this.redis.set(redisKey, 'processing', 'EX', 60, 'NX');

    if (acquired === null) {
      const cached = await this.redis.get(redisKey);
      if (cached && cached !== 'processing') {
        return of(JSON.parse(cached) as unknown);
      }
      throw new ConflictException('İşleminiz devam ediyor, lütfen bekleyin');
    }

    return next.handle().pipe(
      tap((body) => {
        void this.redis.set(redisKey, JSON.stringify(body), 'EX', 600);
      }),
    );
  }
}
