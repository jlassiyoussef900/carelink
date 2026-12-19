import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  caregiverSchema,
  changeLinkSchema,
  childSchema,
  uuidSchema,
  type ChangeLink,
  type NewCaregiver,
  type NewChild,
} from './family.schemas.js';
import { FamilyService } from './family.service.js';

/** Who acts for whom. Never through `X-Patient-Id`: only for yourself. */
@Controller('family')
export class FamilyController {
  constructor(private readonly family: FamilyService) {}

  @Get()
  list(@CurrentUser('patient') user: AuthUser) {
    return this.family.list(user);
  }

  @Post('children')
  addChild(
    @CurrentUser('patient') user: AuthUser,
    @Body({ schema: childSchema }) body: NewChild,
  ) {
    return this.family.addChild(user, body);
  }

  @Delete('children/:patientId')
  @HttpCode(204)
  removeChild(
    @CurrentUser('patient') user: AuthUser,
    @Param('patientId', { schema: uuidSchema }) patientId: string,
  ) {
    return this.family.removeChild(user, patientId);
  }

  // The answer says whether a patient account exists, so not many at once.
  @Post('caregivers')
  @UseGuards(ThrottlerGuard)
  invite(
    @CurrentUser('patient') user: AuthUser,
    @Body({ schema: caregiverSchema }) body: NewCaregiver,
  ) {
    return this.family.invite(user, body);
  }

  @Post('links/:id/accept')
  @HttpCode(204)
  accept(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
  ) {
    return this.family.accept(user, id);
  }

  @Patch('links/:id')
  @HttpCode(204)
  changeAccess(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
    @Body({ schema: changeLinkSchema }) body: ChangeLink,
  ) {
    return this.family.changeAccess(user, id, body);
  }

  @Delete('links/:id')
  @HttpCode(204)
  end(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: uuidSchema }) id: string,
  ) {
    return this.family.end(user, id);
  }
}
