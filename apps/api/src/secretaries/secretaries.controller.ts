import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  addSecretarySchema,
  secretaryIdSchema,
  type AddSecretary,
} from './secretaries.schemas.js';
import { SecretariesService } from './secretaries.service.js';

/** A doctor's own secretaries. */
@Controller('doctors/me/secretaries')
export class DoctorSecretariesController {
  constructor(private readonly secretaries: SecretariesService) {}

  @Get()
  list(@CurrentUser('doctor') user: AuthUser) {
    return this.secretaries.list(user.id);
  }

  @Post()
  add(
    @CurrentUser('doctor') user: AuthUser,
    @Body({ schema: addSecretarySchema }) { email }: AddSecretary,
  ) {
    return this.secretaries.add(user.id, email);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser('doctor') user: AuthUser,
    @Param('id', { schema: secretaryIdSchema }) id: string,
  ) {
    return this.secretaries.remove(user.id, id);
  }
}

/** The doctors a secretary works for. */
@Controller('secretary/doctors')
export class SecretaryDoctorsController {
  constructor(private readonly secretaries: SecretariesService) {}

  @Get()
  list(@CurrentUser('secretary') user: AuthUser) {
    return this.secretaries.listDoctors(user.id);
  }
}
