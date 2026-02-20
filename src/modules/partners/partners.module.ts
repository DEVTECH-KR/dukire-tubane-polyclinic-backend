import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Partner } from './entities/partner.entity';
import { PartnershipApplication } from './entities/partnership-application.entity';
import { PartnersService } from './partners.service';
import {
  PartnersController,
  AdminPartnersController,
  AdminPartnershipRequestsController,
} from './partners.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Partner, PartnershipApplication]),
    NotificationsModule,
  ],
  controllers: [
    PartnersController,
    AdminPartnersController,
    AdminPartnershipRequestsController,
  ],
  providers: [PartnersService],
  exports: [PartnersService],
})
export class PartnersModule {}
