import {
  Body,
  Controller,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import type { AuthUser } from '../auth/auth-user.js';
import { AUTH_COOKIE } from '../auth/constants.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AccountDeletionService } from './account-deletion.service.js';
import { type DeleteAccount, deleteAccountSchema } from './account.schemas.js';

@Controller('account')
export class AccountController {
  constructor(private readonly deletion: AccountDeletionService) {}

  /** Asks for the password again, with the login's limit of tries. */
  @Post('delete')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard, JwtAuthGuard)
  async delete(
    @CurrentUser() user: AuthUser,
    @Body({ schema: deleteAccountSchema }) body: DeleteAccount,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.deletion.delete(user.id, body);
    res.clearCookie(AUTH_COOKIE, { path: '/' });
  }
}
