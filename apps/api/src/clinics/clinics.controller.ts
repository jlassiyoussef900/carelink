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
  clinicProfileSchema,
  createClinicSchema,
  departmentIdSchema,
  departmentSchema,
  inviteSchema,
  placeSchema,
  searchClinicsSchema,
  uuidSchema,
  type ClinicProfile,
  type CreateClinic,
  type DepartmentInput,
  type InviteInput,
  type PlaceInput,
  type SearchClinics,
} from './clinics.schemas.js';
import { ClinicsService } from './clinics.service.js';
import { ClinicMembersService } from './members.service.js';

@Controller('clinics')
export class ClinicsController {
  constructor(
    private readonly clinics: ClinicsService,
    private readonly members: ClinicMembersService,
  ) {}

  @Get()
  search(@Query({ schema: searchClinicsSchema }) query: SearchClinics) {
    return this.clinics.search(query);
  }

  // Before ':id', so this word is not read as an id.
  @Get('mine')
  mine(@CurrentUser('clinic') user: AuthUser) {
    return this.clinics.mine(user);
  }

  @Post()
  create(
    @CurrentUser('admin') admin: AuthUser,
    @Body({ schema: createClinicSchema }) dto: CreateClinic,
  ) {
    return this.clinics.create(admin, dto);
  }

  @Get(':id')
  findOne(@Param('id', { schema: uuidSchema }) id: string) {
    return this.clinics.findOne(id);
  }

  @Get(':id/manage')
  manage(
    @CurrentUser('clinic') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
  ) {
    return this.clinics.manage(user, id);
  }

  @Get(':id/totals')
  totals(
    @CurrentUser('clinic') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
  ) {
    return this.clinics.totals(user, id);
  }

  @Put(':id/profile')
  saveProfile(
    @CurrentUser('clinic') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
    @Body({ schema: clinicProfileSchema }) dto: ClinicProfile,
  ) {
    return this.clinics.saveProfile(user, id, dto);
  }

  @Post(':id/departments')
  addDepartment(
    @CurrentUser('clinic') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
    @Body({ schema: departmentSchema }) dto: DepartmentInput,
  ) {
    return this.clinics.addDepartment(user, id, dto);
  }

  @Put(':id/departments/:departmentId')
  saveDepartment(
    @CurrentUser('clinic') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
    @Param('departmentId', { schema: departmentIdSchema }) departmentId: number,
    @Body({ schema: departmentSchema }) dto: DepartmentInput,
  ) {
    return this.clinics.saveDepartment(user, id, departmentId, dto);
  }

  @Delete(':id/departments/:departmentId')
  @HttpCode(204)
  deleteDepartment(
    @CurrentUser('clinic') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
    @Param('departmentId', { schema: departmentIdSchema }) departmentId: number,
  ) {
    return this.clinics.deleteDepartment(user, id, departmentId);
  }

  @Post(':id/doctors')
  @HttpCode(204)
  invite(
    @CurrentUser('clinic') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
    @Body({ schema: inviteSchema }) dto: InviteInput,
  ) {
    return this.members.invite(user, id, dto);
  }

  @Put(':id/doctors/:doctorId')
  @HttpCode(204)
  place(
    @CurrentUser('clinic') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
    @Param('doctorId', { schema: uuidSchema }) doctorId: string,
    @Body({ schema: placeSchema }) { departmentId }: PlaceInput,
  ) {
    return this.members.place(user, id, doctorId, departmentId);
  }

  @Delete(':id/doctors/:doctorId')
  @HttpCode(204)
  remove(
    @CurrentUser('clinic') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
    @Param('doctorId', { schema: uuidSchema }) doctorId: string,
  ) {
    return this.members.remove(user, id, doctorId);
  }
}

/** A doctor's own clinic and invitations. */
@Controller('doctors/me/clinic')
export class DoctorClinicController {
  constructor(private readonly members: ClinicMembersService) {}

  @Get()
  own(@CurrentUser('doctor') user: AuthUser) {
    return this.members.ownClinics(user);
  }

  @Post(':clinicId/accept')
  @HttpCode(204)
  accept(
    @CurrentUser('doctor') user: AuthUser,
    @Param('clinicId', { schema: uuidSchema }) clinicId: string,
  ) {
    return this.members.accept(user, clinicId);
  }

  @Delete(':clinicId')
  @HttpCode(204)
  leave(
    @CurrentUser('doctor') user: AuthUser,
    @Param('clinicId', { schema: uuidSchema }) clinicId: string,
  ) {
    return this.members.leave(user, clinicId);
  }
}
