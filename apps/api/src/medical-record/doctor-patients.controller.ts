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
  timelineQuerySchema,
  uuidSchema,
  type EntryBody,
  type TimelineQuery,
} from './medical-record.schemas.js';
import { MedicalRecordService } from './medical-record.service.js';

/**
 * The records patients share with the logged-in doctor. Without an open share
 * a patient answers 404. Secretaries have no route here.
 */
@Controller('doctors/me/patients')
export class DoctorPatientsController {
  constructor(private readonly record: MedicalRecordService) {}

  @Get()
  patients(@CurrentUser('doctor') user: AuthUser) {
    return this.record.doctorPatients(user);
  }

  @Get(':patientId/record')
  timeline(
    @CurrentUser('doctor') user: AuthUser,
    @Param('patientId', { schema: uuidSchema }) patientId: string,
    @Query({ schema: timelineQuerySchema }) query: TimelineQuery,
  ) {
    return this.record.doctorRecord(user, patientId, query);
  }

  @Post(':patientId/record')
  add(
    @CurrentUser('doctor') user: AuthUser,
    @Param('patientId', { schema: uuidSchema }) patientId: string,
    @Body({ schema: entrySchema }) body: EntryBody,
  ) {
    return this.record.doctorAdd(user, patientId, body);
  }

  @Post(':patientId/record/:entryId/correction')
  correct(
    @CurrentUser('doctor') user: AuthUser,
    @Param('patientId', { schema: uuidSchema }) patientId: string,
    @Param('entryId', { schema: uuidSchema }) entryId: string,
    @Body({ schema: entrySchema }) body: EntryBody,
  ) {
    return this.record.doctorCorrect(user, patientId, entryId, body);
  }

  @Delete(':patientId/record/:entryId')
  @HttpCode(204)
  remove(
    @CurrentUser('doctor') user: AuthUser,
    @Param('patientId', { schema: uuidSchema }) patientId: string,
    @Param('entryId', { schema: uuidSchema }) entryId: string,
  ) {
    return this.record.doctorRemove(user, patientId, entryId);
  }
}
