import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  createCitySchema,
  createSecretarySchema,
  createSpecialtySchema,
  doctorIdSchema,
  doctorListSchema,
  userIdSchema,
  userSearchSchema,
  userStatusSchema,
  verificationSchema,
  type CreateCity,
  type CreateSecretary,
  type CreateSpecialty,
  type DoctorListQuery,
  type UserSearchQuery,
  type UserStatusChange,
  type Verification,
} from './admin.schemas.js';
import { AdminService } from './admin.service.js';

/** Admin only: `@CurrentUser('admin')` answers 401 or 403 for anyone else. */
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('doctors')
  doctors(
    @CurrentUser('admin') _user: AuthUser,
    @Query({ schema: doctorListSchema }) query: DoctorListQuery,
  ) {
    return this.admin.listDoctors(query);
  }

  @Patch('doctors/:id/verification')
  verify(
    @CurrentUser('admin') user: AuthUser,
    @Param('id', { schema: doctorIdSchema }) id: string,
    @Body({ schema: verificationSchema }) body: Verification,
  ) {
    return this.admin.setVerification(user, id, body);
  }

  @Get('users')
  users(
    @CurrentUser('admin') _user: AuthUser,
    @Query({ schema: userSearchSchema }) query: UserSearchQuery,
  ) {
    return this.admin.searchUsers(query);
  }

  @Patch('users/:id/status')
  setStatus(
    @CurrentUser('admin') user: AuthUser,
    @Param('id', { schema: userIdSchema }) id: string,
    @Body({ schema: userStatusSchema }) body: UserStatusChange,
  ) {
    return this.admin.setUserStatus(user, id, body);
  }

  @Post('secretaries')
  createSecretary(
    @CurrentUser('admin') user: AuthUser,
    @Body({ schema: createSecretarySchema }) body: CreateSecretary,
  ) {
    return this.admin.createSecretary(user, body);
  }

  @Post('specialties')
  createSpecialty(
    @CurrentUser('admin') user: AuthUser,
    @Body({ schema: createSpecialtySchema }) body: CreateSpecialty,
  ) {
    return this.admin.createSpecialty(user, body);
  }

  @Post('cities')
  createCity(
    @CurrentUser('admin') user: AuthUser,
    @Body({ schema: createCitySchema }) body: CreateCity,
  ) {
    return this.admin.createCity(user, body);
  }
}
