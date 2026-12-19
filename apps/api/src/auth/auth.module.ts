import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { ActingForGuard } from '../family/acting-for.guard.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { TOKEN_TTL_SECONDS } from './constants.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { PasswordService } from './password.service.js';
import { RolesGuard } from './roles.guard.js';
import { SessionGuard } from './session.guard.js';

/**
 * SessionGuard runs on every route and sets `req.user` when a valid token is sent.
 * To protect routes, import this module and use either
 * `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles('doctor')` + `@CurrentUser()`,
 * or `@CurrentUser('doctor')` from `common/current-user.ts` (401/403 by itself).
 */
@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.getOrThrow<string>('JWT_SECRET');
        if (secret.length < 32) {
          throw new Error('JWT_SECRET must be at least 32 characters');
        }
        return { secret, signOptions: { expiresIn: TOKEN_TTL_SECONDS } };
      },
    }),
    // Login only: 5 attempts per minute per IP.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 5 }]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    JwtAuthGuard,
    RolesGuard,
    { provide: APP_GUARD, useClass: SessionGuard },
    // Second, because it needs the user.
    { provide: APP_GUARD, useClass: ActingForGuard },
  ],
  exports: [AuthService, PasswordService, JwtModule, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
