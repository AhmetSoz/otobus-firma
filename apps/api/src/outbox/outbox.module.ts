import { Module } from '@nestjs/common';
import { PrismaModule } from '../infra/prisma/prisma.module';
import { TicketingModule } from '../ticketing/ticketing.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UetdsModule } from '../uetds/uetds.module';
import { InvoicingModule } from '../invoicing/invoicing.module';
import { OutboxWorker } from './outbox.worker';

@Module({
  imports: [
    PrismaModule,
    TicketingModule,
    NotificationsModule,
    UetdsModule,
    InvoicingModule,
  ],
  providers: [OutboxWorker],
})
export class OutboxModule {}
