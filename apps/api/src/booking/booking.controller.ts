import { Body, Controller, Get, Param, Post, UsePipes, UseGuards, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  createBookingSchema,
  cancelBookingSchema,
  CreateBookingInput,
  CancelBookingInput,
} from '@otobus/validators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { BookingService } from './booking.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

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

  @Post(':pnr/cancel')
  async cancel(
    @Param('pnr') pnr: string,
    @Body(new ZodValidationPipe(cancelBookingSchema)) body: CancelBookingInput,
  ) {
    return this.booking.cancel(pnr, body.lastName);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getUserBookings(@Req() req: any) {
    // JwtAuthGuard places decoded token into req.user
    const userId = req.user.sub;
    return this.booking.getUserBookings(userId);
  }
}
