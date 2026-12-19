import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { doctorIdSchema } from '../doctors/doctors.schemas.js';
import { PhotoService } from './photo.service.js';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const asImage = (photo: { mimeType: string; data: Uint8Array }) =>
  new StreamableFile(Buffer.from(photo.data), {
    type: photo.mimeType,
    length: photo.data.length,
  });

/** The logged-in user's own photo, whatever their role. */
@Controller('account/photo')
@UseGuards(JwtAuthGuard)
export class OwnPhotoController {
  constructor(private readonly photos: PhotoService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 0 },
    }),
  )
  save(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    return this.photos.save(user.id, file);
  }

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async own(@CurrentUser() user: AuthUser) {
    return asImage(await this.photos.ownPhoto(user.id));
  }

  @Delete()
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser) {
    return this.photos.remove(user.id);
  }
}

@Controller('doctors')
export class DoctorPhotoController {
  constructor(private readonly photos: PhotoService) {}

  // Kept a few minutes only, so a removed photo soon disappears.
  @Get(':id/photo')
  @Header('Cache-Control', 'public, max-age=300')
  @Header('X-Content-Type-Options', 'nosniff')
  async photo(@Param('id', { schema: doctorIdSchema }) id: string) {
    return asImage(await this.photos.doctorPhoto(id));
  }
}
