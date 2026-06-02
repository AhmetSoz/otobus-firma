import { Controller, Get, Post, Body, UseGuards, UsePipes } from '@nestjs/common';
import { BusService } from './bus.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@otobus/db';
import {
  createSeatLayoutSchema,
  createBusTypeSchema,
  createBusSchema,
  CreateSeatLayoutInput,
  CreateBusTypeInput,
  CreateBusInput,
} from '@otobus/validators';

@Controller('bus')
export class BusController {
  constructor(private readonly busService: BusService) {}

  @Get('seat-layouts')
  async getSeatLayouts() {
    return this.busService.getSeatLayouts();
  }

  @Post('seat-layouts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @UsePipes(new ZodValidationPipe(createSeatLayoutSchema))
  async createSeatLayout(@Body() body: CreateSeatLayoutInput) {
    return this.busService.createSeatLayout(body);
  }

  @Get('types')
  async getBusTypes() {
    return this.busService.getBusTypes();
  }

  @Post('types')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @UsePipes(new ZodValidationPipe(createBusTypeSchema))
  async createBusType(@Body() body: CreateBusTypeInput) {
    return this.busService.createBusType(body);
  }

  @Get()
  async getBuses() {
    return this.busService.getBuses();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @UsePipes(new ZodValidationPipe(createBusSchema))
  async createBus(@Body() body: CreateBusInput) {
    return this.busService.createBus(body);
  }
}
