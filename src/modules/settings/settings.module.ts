import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Settings } from './entities/settings.entity';
import { SettingsService } from './settings.service';
import { SettingsController, AdminSettingsController } from './settings.controller';
import { Department } from '@modules/departments/entities/department.entity';
import { Doctor } from '@modules/doctors/entities/doctor.entity';
import { Service } from '@modules/services/entities/service.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Settings, Department, Doctor, Service])],
  controllers: [SettingsController, AdminSettingsController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
