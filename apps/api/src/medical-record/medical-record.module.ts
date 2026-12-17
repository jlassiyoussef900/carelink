import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { DoctorPatientsController } from './doctor-patients.controller.js';
import { MedicalRecordService } from './medical-record.service.js';
import { PatientRecordController } from './patient-record.controller.js';

@Module({
  imports: [PrismaModule],
  controllers: [PatientRecordController, DoctorPatientsController],
  providers: [MedicalRecordService],
})
export class MedicalRecordModule {}
