import { Module } from '@nestjs/common';
import { CentersController } from './centers.controller';
import { MembershipsController } from './memberships.controller';
import { MembershipsService } from './memberships.service';

@Module({
  controllers: [MembershipsController, CentersController],
  providers: [MembershipsService],
})
export class MembershipsModule {}
