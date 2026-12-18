import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { MedicinesModule } from '../medicines/medicines.module.js';
import { PrescriptionReader } from './prescription-reader.js';
import { PrescriptionsController } from './prescriptions.controller.js';
import { PrescriptionsService } from './prescriptions.service.js';

@Module({
  imports: [AuthModule, MedicinesModule],
  controllers: [PrescriptionsController],
  providers: [PrescriptionReader, PrescriptionsService],
})
export class PrescriptionsModule {}
