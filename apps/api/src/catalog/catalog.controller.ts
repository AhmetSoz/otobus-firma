import { Controller, Get, Post, Body, Query, UseGuards, UsePipes } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@otobus/db';
import {
  createCitySchema,
  createTerminalSchema,
  CreateCityInput,
  CreateTerminalInput,
} from '@otobus/validators';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('cities')
  async getCities() {
    return this.catalogService.getCities();
  }

  @Post('cities')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @UsePipes(new ZodValidationPipe(createCitySchema))
  async createCity(@Body() body: CreateCityInput) {
    return this.catalogService.createCity(body);
  }

  @Get('terminals')
  async getTerminals(@Query('cityId') cityId?: string) {
    return this.catalogService.getTerminals(cityId);
  }

  @Post('terminals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @UsePipes(new ZodValidationPipe(createTerminalSchema))
  async createTerminal(@Body() body: CreateTerminalInput) {
    return this.catalogService.createTerminal(body);
  }
}
