import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import { doctorIdSchema } from '../doctors/doctors.schemas.js';
import {
  saveScheduleSchema,
  slotsQuerySchema,
  type SaveSchedule,
  type SlotsQuery,
} from './availability.schemas.js';
import { AvailabilityService } from './availability.service.js';

@Controller('doctors')
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Get('me/availability')
  getOwn(@CurrentUser('doctor') user: AuthUser) {
    return this.availability.getSchedule(user.id);
  }

  @Put('me/availability')
  saveOwn(
    @CurrentUser('doctor') user: AuthUser,
    @Body({ schema: saveScheduleSchema }) body: SaveSchedule,
  ) {
    return this.availability.saveSchedule(user.id, body);
  }

  @Get(':id/slots')
  getSlots(
    @Param('id', { schema: doctorIdSchema }) id: string,
    @Query({ schema: slotsQuerySchema }) query: SlotsQuery,
  ) {
    return this.availability.getFreeSlots(id, query);
  }
}
