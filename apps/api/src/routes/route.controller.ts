import { Controller, Get, Post, Body, UseGuards, UsePipes } from '@nestjs/common';
import { RouteService } from './route.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@otobus/db';
import { createRouteSchema, CreateRouteInput } from '@otobus/validators';

@Controller('routes')
export class RouteController {
  constructor(private readonly routeService: RouteService) {}

  @Get()
  async getRoutes() {
    return this.routeService.getRoutes();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @UsePipes(new ZodValidationPipe(createRouteSchema))
  async createRoute(@Body() body: CreateRouteInput) {
    return this.routeService.createRoute(body);
  }
}
