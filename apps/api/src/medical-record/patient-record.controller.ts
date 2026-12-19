import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  entrySchema,
  shareSchema,
  timelineQuerySchema,
  uuidSchema,
  type EntryBody,
  type ShareBody,
  type TimelineQuery,
} from './medical-record.schemas.js';
import { MedicalRecordService } from './medical-record.service.js';

/** The logged-in patient's own record, and who they share it with. */
@Controller('patients/me/record')
export class PatientRecordController {
  constructor(private readonly record: MedicalRecordService) {}

  @Get()
  timeline(
    @CurrentUser('patient') user: AuthUser,
    @Query({ schema: timelineQuerySchema }) query: TimelineQuery,
  ) {
    return this.record.patientTimeline(user, query);
  }

  @Post()
  add(
    @CurrentUser('patient') user: AuthUser,
    @Body({ schema: entrySchema }) body: EntryBody,
  ) {
    return this.record.patientAdd(user, body);
  }

  @Get('shares')
  shares(@CurrentUser('patient') user: AuthUser) {
    return this.record.shares(user);
  }

  @Post('shares')
  share(
    @CurrentUser('patient') user: AuthUser,
    @Body({ schema: shareSchema }) body: ShareBody,
  ) {
    return this.record.share(user, body);
  }

  @Delete('shares/:doctorId')
  @HttpCode(204)
  unshare(
    @CurrentUser('patient') user: AuthUser,
    @Param('doctorId', { schema: uuidSchema }) doctorId: string,
  ) {
    return this.record.unshare(user, doctorId);
  }

  @Post(':entryId/correction')
  correct(
    @CurrentUser('patient') user: AuthUser,
    @Param('entryId', { schema: uuidSchema }) entryId: string,
    @Body({ schema: entrySchema }) body: EntryBody,
  ) {
    return this.record.patientCorrect(user, entryId, body);
  }

  /** Marks the entry as entered in error. Nothing is deleted. */
  @Delete(':entryId')
  @HttpCode(204)
  remove(
    @CurrentUser('patient') user: AuthUser,
    @Param('entryId', { schema: uuidSchema }) entryId: string,
  ) {
    return this.record.patientRemove(user, entryId);
  }
}
