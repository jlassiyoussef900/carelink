import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import {
  type ForgotPassword,
  forgotPasswordSchema,
  type ResetPassword,
  resetPasswordSchema,
} from './account.schemas.js';
import { PasswordResetService } from './password-reset.service.js';

/** 5 calls a minute per address, like the login. */
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class PasswordResetController {
  constructor(private readonly resets: PasswordResetService) {}

  /** The same answer whether the account exists or not. */
  @Post('forgot-password')
  @HttpCode(204)
  forgot(@Body({ schema: forgotPasswordSchema }) body: ForgotPassword) {
    return this.resets.request(body);
  }

  @Post('reset-password')
  @HttpCode(204)
  reset(@Body({ schema: resetPasswordSchema }) body: ResetPassword) {
    return this.resets.reset(body);
  }
}
