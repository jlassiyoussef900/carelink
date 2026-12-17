import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import type { AuthUser } from '../common/current-user.js';
import {
  appointmentIdSchema,
  changeStatusSchema,
  type ChangeStatus,
} from './appointments.schemas.js';
import { AppointmentsService } from './appointments.service.js';

@Controller('appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('patient', 'doctor', 'secretary')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get(':id')
  getOne(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: appointmentIdSchema }) id: string,
  ) {
    return this.appointments.getOne(user, id);
  }

  @Patch(':id/status')
  changeStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: appointmentIdSchema }) id: string,
    @Body({ schema: changeStatusSchema }) body: ChangeStatus,
  ) {
    return this.appointments.changeStatus(user, id, body);
  }
}
