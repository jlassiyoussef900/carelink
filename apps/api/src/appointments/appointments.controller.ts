import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import type { AuthUser } from '../common/current-user.js';
import { ActsFor } from '../family/acts-for.js';
import {
  appointmentIdSchema,
  changeStatusSchema,
  type ChangeStatus,
} from './appointments.schemas.js';
import { AppointmentsService } from './appointments.service.js';
import {
  bookSchema,
  type BookAppointment,
  rescheduleSchema,
  type Reschedule,
} from './booking.js';

@Controller('appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('patient', 'doctor', 'secretary')
@ActsFor('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  /** A patient requests a free slot. The class allows doctors too; this route doesn't. */
  @Post()
  @Roles('patient')
  book(
    @CurrentUser() user: AuthUser,
    @Body({ schema: bookSchema }) body: BookAppointment,
  ) {
    return this.appointments.book(user, body);
  }

  @Get(':id')
  getOne(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: appointmentIdSchema }) id: string,
  ) {
    return this.appointments.getOne(user, id);
  }

  /** Moves the appointment to another free time of the same doctor. */
  @Post(':id/reschedule')
  reschedule(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: appointmentIdSchema }) id: string,
    @Body({ schema: rescheduleSchema }) body: Reschedule,
  ) {
    return this.appointments.reschedule(user, id, body);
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
