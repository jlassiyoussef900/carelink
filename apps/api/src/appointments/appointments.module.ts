import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AvailabilityModule } from '../availability/availability.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AppointmentsController } from './appointments.controller.js';
import { DoctorDashboardController } from './doctor-dashboard.controller.js';
import { SecretaryDashboardController } from './secretary-dashboard.controller.js';
import { PatientAppointmentsController } from './patient-appointments.controller.js';
import { AppointmentsService } from './appointments.service.js';

@Module({
  imports: [AuthModule, AvailabilityModule, PrismaModule],
  controllers: [
    AppointmentsController,
    DoctorDashboardController,
    SecretaryDashboardController,
    PatientAppointmentsController,
  ],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
