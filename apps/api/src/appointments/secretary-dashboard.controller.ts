import { Controller, Get, Param, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  dashboardQuerySchema,
  doctorIdSchema,
  type DashboardQuery,
} from './appointments.schemas.js';
import { AppointmentsService } from './appointments.service.js';

@Controller('secretary/doctors/:doctorId/dashboard')
export class SecretaryDashboardController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get()
  get(
    @CurrentUser('secretary') user: AuthUser,
    @Param('doctorId', { schema: doctorIdSchema }) doctorId: string,
    @Query({ schema: dashboardQuerySchema }) query: DashboardQuery,
  ) {
    return this.appointments.getSecretaryDashboard(user, doctorId, query);
  }
}
