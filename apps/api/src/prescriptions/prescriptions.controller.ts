import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { photoType } from './photo-type.js';
import { PrescriptionReader } from './prescription-reader.js';
import {
  checkPrescriptionSchema,
  type CheckPrescription,
} from './prescriptions.schemas.js';
import { PrescriptionsService } from './prescriptions.service.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Nothing here is saved: a prescription is health data. */
@Controller('prescriptions')
@UseGuards(JwtAuthGuard)
export class PrescriptionsController {
  constructor(
    private readonly reader: PrescriptionReader,
    private readonly prescriptions: PrescriptionsService,
  ) {}

  /** Each scan costs money, so it needs a login and has the login's limit. */
  @Post('scan')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @UseInterceptors(
    FileInterceptor('photo', {
      limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 0 },
    }),
  )
  async scan(@UploadedFile() photo?: { buffer: Buffer }) {
    const type = photo && photoType(photo.buffer);
    if (!type) {
      throw new BadRequestException('Envoyez une photo JPEG, PNG ou WebP');
    }
    return { medicines: await this.reader.read(photo.buffer, type) };
  }

  @Post('check')
  @HttpCode(200)
  check(@Body({ schema: checkPrescriptionSchema }) body: CheckPrescription) {
    return this.prescriptions.check(body);
  }
}
