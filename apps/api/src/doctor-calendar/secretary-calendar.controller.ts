import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import { weekQuerySchema, type WeekQuery } from './calendar.schemas.js';
import { SecretaryCalendarService } from './secretary-calendar.service.js';

/** The week of all the doctors a secretary works for. Secretaries only. */
@Controller('secretary/calendar')
export class SecretaryCalendarController {
  constructor(private readonly calendar: SecretaryCalendarService) {}

  @Get()
  week(
    @CurrentUser('secretary') user: AuthUser,
    @Query({ schema: weekQuerySchema }) query: WeekQuery,
  ) {
    return this.calendar.week(user, query);
  }
}
