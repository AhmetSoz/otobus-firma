import { Module } from '@nestjs/common';
import { PrismaModule } from '../infra/prisma/prisma.module';
import { MAIL_PORT, SMS_PORT } from './notification.ports';
import { StubMailAdapter, StubSmsAdapter } from './stub-notification.adapters';

@Module({
  imports: [PrismaModule],
  providers: [
    StubMailAdapter,
    StubSmsAdapter,
    {
      provide: MAIL_PORT,
      useClass: StubMailAdapter,
    },
    {
      provide: SMS_PORT,
      useClass: StubSmsAdapter,
    },
  ],
  exports: [MAIL_PORT, SMS_PORT],
})
export class NotificationsModule {}
