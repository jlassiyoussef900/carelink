import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  doctorIdSchema,
  documentIdSchema,
  updateSchema,
  uploadSchema,
  type Update,
  type Upload,
} from './documents.schemas.js';
import { DocumentsService } from './documents.service.js';

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Sent as a file the browser shows, never runs, and doesn't keep. */
function asFile({ type, data }: { type: string; data: Uint8Array }) {
  const extension = type === 'application/pdf' ? 'pdf' : type.split('/')[1];
  return new StreamableFile(Buffer.from(data), {
    type,
    length: data.length,
    disposition: `inline; filename="document.${extension}"`,
  });
}

/** The patient's own documents. */
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  list(@CurrentUser('patient') user: AuthUser) {
    return this.documents.list(user);
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 3 },
    }),
  )
  upload(
    @CurrentUser('patient') user: AuthUser,
    @Body({ schema: uploadSchema }) fields: Upload,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    return this.documents.upload(user, fields, file);
  }

  @Get(':id/file')
  // Checked to be a PDF or a photo; never guessed as anything else, never kept.
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async file(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: documentIdSchema }) id: string,
  ) {
    return asFile(await this.documents.file(user, id));
  }

  @Patch(':id')
  update(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: documentIdSchema }) id: string,
    @Body({ schema: updateSchema }) changes: Update,
  ) {
    return this.documents.update(user, id, changes);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: documentIdSchema }) id: string,
  ) {
    return this.documents.remove(user, id);
  }

  /** Each reading costs money, so it has the login's limit. */
  @Post(':id/read-text')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  readText(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: documentIdSchema }) id: string,
  ) {
    return this.documents.readText(user, id);
  }

  @Put(':id/shares/:doctorId')
  share(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: documentIdSchema }) id: string,
    @Param('doctorId', { schema: doctorIdSchema }) doctorId: string,
  ) {
    return this.documents.share(user, id, doctorId);
  }

  @Delete(':id/shares/:doctorId')
  unshare(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: documentIdSchema }) id: string,
    @Param('doctorId', { schema: doctorIdSchema }) doctorId: string,
  ) {
    return this.documents.unshare(user, id, doctorId);
  }
}

/** The documents patients shared with this doctor. */
@Controller('doctors/me/documents')
export class DoctorDocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  list(@CurrentUser('doctor') user: AuthUser) {
    return this.documents.sharedWithDoctor(user);
  }

  @Get(':id/file')
  // Checked to be a PDF or a photo; never guessed as anything else, never kept.
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async file(
    @CurrentUser('doctor') user: AuthUser,
    @Param('id', { schema: documentIdSchema }) id: string,
  ) {
    return asFile(await this.documents.fileForDoctor(user, id));
  }
}
