import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AccountController } from './account.controller.js';
import { AccountDeletionService } from './account-deletion.service.js';
import { DevOutboxController } from './dev-outbox.controller.js';
import { DevOutbox } from './dev-outbox.js';
import { PasswordResetController } from './password-reset.controller.js';
import { PasswordResetService } from './password-reset.service.js';
import {
  DoctorPhotoController,
  OwnPhotoController,
} from './photo.controller.js';
import { PhotoService } from './photo.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [
    AccountController,
    OwnPhotoController,
    DoctorPhotoController,
    PasswordResetController,
    DevOutboxController,
  ],
  providers: [
    AccountDeletionService,
    PhotoService,
    PasswordResetService,
    DevOutbox,
  ],
})
export class AccountModule {}
