import { Body, Controller, Param, Post, UsePipes } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createBookingSchema, CreateBookingInput } from '@otobus/validators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { BookingService } from './booking.service';

@ApiTags('bookings')
@Controller('bookings')
export class BookingController {
  constructor(private readonly booking: BookingService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(createBookingSchema))
  async create(@Body() body: CreateBookingInput) {
    return this.booking.create(body);
  }

  @Post(':pnr/confirm')
  async confirm(@Param('pnr') pnr: string) {
    return this.booking.confirm(pnr);
  }
}
