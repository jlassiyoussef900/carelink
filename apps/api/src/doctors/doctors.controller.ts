import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import { searchDoctorsSchema, type SearchDoctorsQuery } from './doctor-search.js';
import {
  doctorIdSchema,
  saveDoctorProfileSchema,
  type SaveDoctorProfile,
} from './doctors.schemas.js';
import { DoctorsService } from './doctors.service.js';

@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctors: DoctorsService) {}

  // Public search. It has no path, so it can't clash with `me` or `:id`.
  @Get()
  search(@Query({ schema: searchDoctorsSchema }) query: SearchDoctorsQuery) {
    return this.doctors.searchDoctors(query);
  }

  // The profile is always found through the logged-in user, never through an id
  // from the request, so a doctor can't reach someone else's.
  @Get('me')
  getOwn(@CurrentUser('doctor') user: AuthUser) {
    return this.doctors.getOwnProfile(user.id);
  }

  @Put('me')
  saveOwn(
    @CurrentUser('doctor') user: AuthUser,
    @Body({ schema: saveDoctorProfileSchema }) body: SaveDoctorProfile,
  ) {
    return this.doctors.saveOwnProfile(user.id, body);
  }

  // Keep this after `me`: Express uses the first route that matches.
  @Get(':id')
  getPublic(@Param('id', { schema: doctorIdSchema }) id: string) {
    return this.doctors.getPublicProfile(id);
  }
}
