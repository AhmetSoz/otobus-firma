import { Module } from '@nestjs/common';
import { BookingService } from './booking.service';
import { BookingController } from './booking.controller';
import { TicketController } from './ticket.controller';

@Module({
  controllers: [BookingController, TicketController],
  providers: [BookingService],
  exports: [BookingService],
})
export class BookingModule {}
