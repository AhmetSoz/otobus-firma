import { Module } from '@nestjs/common';
import { HoldsController } from './holds.controller';
import { HoldService } from './hold.service';
import { GenderRuleService } from './gender-rule.service';

@Module({
  controllers: [HoldsController],
  providers: [HoldService, GenderRuleService],
  exports: [HoldService, GenderRuleService],
})
export class InventoryModule {}
