import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  dashboardQuerySchema,
  type DashboardQuery,
} from './appointments.schemas.js';
import { AppointmentsService } from './appointments.service.js';

@Controller('doctors/me/dashboard')
export class DoctorDashboardController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get()
  get(
    @CurrentUser('doctor') user: AuthUser,
    @Query({ schema: dashboardQuerySchema }) query: DashboardQuery,
  ) {
    return this.appointments.getDoctorDashboard(user, query);
  }
}
