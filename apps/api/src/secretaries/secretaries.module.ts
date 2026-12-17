import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import {
  DoctorSecretariesController,
  SecretaryDoctorsController,
} from './secretaries.controller.js';
import { SecretariesService } from './secretaries.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [DoctorSecretariesController, SecretaryDoctorsController],
  providers: [SecretariesService],
})
export class SecretariesModule {}
