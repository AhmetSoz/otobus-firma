import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BookingService } from './booking.service';

@ApiTags('tickets')
@Controller('tickets')
export class TicketController {
  constructor(private readonly booking: BookingService) {}

  @Get(':pnr')
  async get(@Param('pnr') pnr: string, @Query('lastName') lastName?: string) {
    if (!lastName) throw new BadRequestException('Soyad (lastName) gerekli');
    return this.booking.findByPnr(pnr, lastName);
  }
}
