import { Controller, Get, Post, Body, Query, Param, UseGuards, UsePipes } from '@nestjs/common';
import { TripService } from './trip.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@otobus/db';
import {
  tripSearchSchema,
  createTripSchema,
  TripSearch,
  CreateTripInput,
} from '@otobus/validators';

@Controller('trips')
export class TripController {
  constructor(private readonly tripService: TripService) {}

  @Get()
  @UsePipes(new ZodValidationPipe(tripSearchSchema))
  async searchTrips(@Query() query: TripSearch) {
    return this.tripService.searchTrips(query.from, query.to, query.date);
  }

  @Get(':id')
  async getTripDetails(@Param('id') id: string) {
    return this.tripService.getTripDetails(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @UsePipes(new ZodValidationPipe(createTripSchema))
  async createTrip(@Body() body: CreateTripInput) {
    return this.tripService.createTrip(body);
  }
}
