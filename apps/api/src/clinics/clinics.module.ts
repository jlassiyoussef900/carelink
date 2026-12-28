import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import {
  ClinicsController,
  DoctorClinicController,
} from './clinics.controller.js';
import { ClinicsService } from './clinics.service.js';
import { ClinicMembersService } from './members.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [ClinicsController, DoctorClinicController],
  providers: [ClinicsService, ClinicMembersService],
})
export class ClinicsModule {}
