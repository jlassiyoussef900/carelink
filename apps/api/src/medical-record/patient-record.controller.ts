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
import { Actor, ActsFor } from '../family/acts-for.js';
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

/**
 * The patient's record, and who they share it with. A family member with this
 * access reads it; only a guardian changes or shares it.
 */
@Controller('patients/me/record')
export class PatientRecordController {
  constructor(private readonly record: MedicalRecordService) {}

  @Get()
  @ActsFor('record')
  timeline(
    @CurrentUser('patient') user: AuthUser,
    @Actor() actor: AuthUser,
    @Query({ schema: timelineQuerySchema }) query: TimelineQuery,
  ) {
    return this.record.patientTimeline(user, actor, query);
  }

  @Post()
  @ActsFor('record', 'guardian')
  add(
    @CurrentUser('patient') user: AuthUser,
    @Actor() actor: AuthUser,
    @Body({ schema: entrySchema }) body: EntryBody,
  ) {
    return this.record.patientAdd(user, actor, body);
  }

  @Get('shares')
  @ActsFor('record', 'guardian')
  shares(@CurrentUser('patient') user: AuthUser) {
    return this.record.shares(user);
  }

  @Post('shares')
  @ActsFor('record', 'guardian')
  share(
    @CurrentUser('patient') user: AuthUser,
    @Actor() actor: AuthUser,
    @Body({ schema: shareSchema }) body: ShareBody,
  ) {
    return this.record.share(user, actor, body);
  }

  @Delete('shares/:doctorId')
  @ActsFor('record', 'guardian')
  @HttpCode(204)
  unshare(
    @CurrentUser('patient') user: AuthUser,
    @Actor() actor: AuthUser,
    @Param('doctorId', { schema: uuidSchema }) doctorId: string,
  ) {
    return this.record.unshare(user, actor, doctorId);
  }

  @Post(':entryId/correction')
  @ActsFor('record', 'guardian')
  correct(
    @CurrentUser('patient') user: AuthUser,
    @Actor() actor: AuthUser,
    @Param('entryId', { schema: uuidSchema }) entryId: string,
    @Body({ schema: entrySchema }) body: EntryBody,
  ) {
    return this.record.patientCorrect(user, actor, entryId, body);
  }

  /** Marks the entry as entered in error. Nothing is deleted. */
  @Delete(':entryId')
  @ActsFor('record', 'guardian')
  @HttpCode(204)
  remove(
    @CurrentUser('patient') user: AuthUser,
    @Actor() actor: AuthUser,
    @Param('entryId', { schema: uuidSchema }) entryId: string,
  ) {
    return this.record.patientRemove(user, actor, entryId);
  }
}
