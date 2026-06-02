import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppConfigModule } from './config/config.module';
import { PrismaModule } from './infra/prisma/prisma.module';
import { RedisModule } from './infra/redis/redis.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { RouteModule } from './routes/route.module';
import { TripModule } from './trips/trip.module';
import { BusModule } from './bus/bus.module';
import { InventoryModule } from './inventory/inventory.module';
import { BookingModule } from './booking/booking.module';
import { PaymentModule } from './payment/payment.module';
import { TicketingModule } from './ticketing/ticketing.module';
import { NotificationsModule } from './notifications/notifications.module';
import { UetdsModule } from './uetds/uetds.module';
import { InvoicingModule } from './invoicing/invoicing.module';
import { OutboxModule } from './outbox/outbox.module';

@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    RedisModule,
    HealthModule,
    AuthModule,
    CatalogModule,
    RouteModule,
    TripModule,
    BusModule,
    InventoryModule,
    BookingModule,
    PaymentModule,
    TicketingModule,
    NotificationsModule,
    UetdsModule,
    InvoicingModule,
    OutboxModule,
    ScheduleModule.forRoot(),
  ],
})
export class AppModule {}

