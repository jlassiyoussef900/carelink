import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import { ActsFor } from '../family/acts-for.js';
import {
  patientAppointmentsQuerySchema,
  type PatientAppointmentsQuery,
} from './appointments.schemas.js';
import { AppointmentsService } from './appointments.service.js';

@Controller('patients/me/appointments')
export class PatientAppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get()
  @ActsFor('appointments')
  list(
    // 401 when nobody is logged in, 403 without the patient role.
    @CurrentUser('patient') user: AuthUser,
    // Only validates: an unknown parameter gives 400.
    @Query({ schema: patientAppointmentsQuerySchema })
    _query: PatientAppointmentsQuery,
  ) {
    return this.appointments.getPatientAppointments(user);
  }
}
