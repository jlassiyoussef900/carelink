import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  appointmentIdSchema,
  noteSchema,
  timeOffIdSchema,
  timeOffSchema,
  weekQuerySchema,
  type NoteInput,
  type TimeOffInput,
  type WeekQuery,
} from './calendar.schemas.js';
import { CalendarService } from './calendar.service.js';

/** The doctor's own calendar, notes and patient list. Doctors only. */
@Controller('doctors/me')
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}

  @Get('calendar')
  week(
    @CurrentUser('doctor') user: AuthUser,
    @Query({ schema: weekQuerySchema }) query: WeekQuery,
  ) {
    return this.calendar.week(user, query);
  }

  @Get('time-off')
  timeOff(@CurrentUser('doctor') user: AuthUser) {
    return this.calendar.timeOff(user);
  }

  @Post('time-off')
  addTimeOff(
    @CurrentUser('doctor') user: AuthUser,
    @Body({ schema: timeOffSchema }) input: TimeOffInput,
  ) {
    return this.calendar.addTimeOff(user, input);
  }

  @Delete('time-off/:id')
  @HttpCode(204)
  removeTimeOff(
    @CurrentUser('doctor') user: AuthUser,
    @Param('id', { schema: timeOffIdSchema }) id: string,
  ) {
    return this.calendar.removeTimeOff(user, id);
  }

  @Get('notes/:appointmentId')
  note(
    @CurrentUser('doctor') user: AuthUser,
    @Param('appointmentId', { schema: appointmentIdSchema }) id: string,
  ) {
    return this.calendar.note(user, id);
  }

  @Put('notes/:appointmentId')
  saveNote(
    @CurrentUser('doctor') user: AuthUser,
    @Param('appointmentId', { schema: appointmentIdSchema }) id: string,
    @Body({ schema: noteSchema }) input: NoteInput,
  ) {
    return this.calendar.saveNote(user, id, input);
  }

  @Get('follow-ups')
  followUps(@CurrentUser('doctor') user: AuthUser) {
    return this.calendar.followUps(user);
  }

  @Get('patient-list')
  patients(@CurrentUser('doctor') user: AuthUser) {
    return this.calendar.patients(user);
  }
}
