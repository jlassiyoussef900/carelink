import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import { ActsFor } from '../family/acts-for.js';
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

/**
 * A patient's own treatments. A family member with this access sees them and
 * marks doses; only a guardian changes them.
 */
@Controller('treatments')
export class TreatmentsController {
  constructor(private readonly treatments: TreatmentsService) {}

  @Get()
  @ActsFor('treatments')
  list(@CurrentUser('patient') user: AuthUser) {
    return this.treatments.list(user);
  }

  @Post()
  @ActsFor('treatments', 'guardian')
  create(
    @CurrentUser('patient') user: AuthUser,
    @Body({ schema: createTreatmentSchema }) input: CreateTreatment,
  ) {
    return this.treatments.create(user, input);
  }

  @Patch(':id')
  @ActsFor('treatments', 'guardian')
  updateUnits(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: treatmentIdSchema }) id: string,
    @Body({ schema: updateUnitsSchema }) input: UpdateUnits,
  ) {
    return this.treatments.updateUnits(user, id, input);
  }

  @Post(':id/stop')
  @ActsFor('treatments', 'guardian')
  stop(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: treatmentIdSchema }) id: string,
  ) {
    return this.treatments.stop(user, id);
  }

  @Put(':id/intakes')
  @ActsFor('treatments')
  recordIntake(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: treatmentIdSchema }) id: string,
    @Body({ schema: intakeSchema }) input: Intake,
  ) {
    return this.treatments.recordIntake(user, id, input);
  }
}
