import { Module } from '@nestjs/common';
import { PrismaModule } from '../infra/prisma/prisma.module';
import { UETDS_PORT } from './uetds.ports';
import { StubUetdsAdapter } from './stub-uetds.adapter';

@Module({
  imports: [PrismaModule],
  providers: [
    StubUetdsAdapter,
    {
      provide: UETDS_PORT,
      useClass: StubUetdsAdapter,
    },
  ],
  exports: [UETDS_PORT],
})
export class UetdsModule {}
