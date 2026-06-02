import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@otobus/db';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    // DB henüz bağlı olmayabilir; bağlanamazsa boot'u kırma (health 'down' raporlar).
    try {
      await this.$connect();
    } catch {
      // sessiz geç — /v1/health db: 'down' gösterecek
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
