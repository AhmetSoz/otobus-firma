import { Module } from '@nestjs/common';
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
  ],
})
export class AppModule {}

