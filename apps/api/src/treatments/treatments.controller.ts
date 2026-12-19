import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  createTreatmentSchema,
  intakeSchema,
  treatmentIdSchema,
  updateUnitsSchema,
  type CreateTreatment,
  type Intake,
  type UpdateUnits,
} from './treatments.schemas.js';
import { TreatmentsService } from './treatments.service.js';

/** A patient's own treatments. Nobody else can see them. */
@Controller('treatments')
export class TreatmentsController {
  constructor(private readonly treatments: TreatmentsService) {}

  @Get()
  list(@CurrentUser('patient') user: AuthUser) {
    return this.treatments.list(user);
  }

  @Post()
  create(
    @CurrentUser('patient') user: AuthUser,
    @Body({ schema: createTreatmentSchema }) input: CreateTreatment,
  ) {
    return this.treatments.create(user, input);
  }

  @Patch(':id')
  updateUnits(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: treatmentIdSchema }) id: string,
    @Body({ schema: updateUnitsSchema }) input: UpdateUnits,
  ) {
    return this.treatments.updateUnits(user, id, input);
  }

  @Post(':id/stop')
  stop(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: treatmentIdSchema }) id: string,
  ) {
    return this.treatments.stop(user, id);
  }

  @Put(':id/intakes')
  recordIntake(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: treatmentIdSchema }) id: string,
    @Body({ schema: intakeSchema }) input: Intake,
  ) {
    return this.treatments.recordIntake(user, id, input);
  }
}
