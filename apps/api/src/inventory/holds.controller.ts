import { Body, Controller, Delete, Param, Post, UsePipes } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { holdRequestSchema, HoldRequest } from '@otobus/validators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { HoldService } from './hold.service';

@ApiTags('holds')
@Controller('holds')
export class HoldsController {
  constructor(private readonly holdService: HoldService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(holdRequestSchema))
  async hold(@Body() body: HoldRequest) {
    return this.holdService.hold(body.tripId, body.seats);
  }

  @Delete(':token')
  async release(@Param('token') token: string) {
    return this.holdService.release(token);
  }
}
