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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import { MAX_FILE_BYTES } from '../documents/documents.controller.js';
import {
  createLabSchema,
  labIdSchema,
  resultSchema,
  searchLabsSchema,
  servicesSchema,
  type CreateLab,
  type ResultInput,
  type SearchLabs,
  type ServicesInput,
} from './labs.schemas.js';
import { LabsService } from './labs.service.js';

@Controller('labs')
export class LabsController {
  constructor(private readonly labs: LabsService) {}

  @Get()
  search(@Query({ schema: searchLabsSchema }) query: SearchLabs) {
    return this.labs.search(query);
  }

  // Before ':id', so these words are not read as an id.
  @Get('mine')
  mine(@CurrentUser('lab') user: AuthUser) {
    return this.labs.mine(user);
  }

  @Get('allowed')
  allowed(@CurrentUser('patient') user: AuthUser) {
    return this.labs.allowed(user);
  }

  @Post()
  create(
    @CurrentUser('admin') admin: AuthUser,
    @Body({ schema: createLabSchema }) dto: CreateLab,
  ) {
    return this.labs.create(admin, dto);
  }

  @Get(':id')
  findOne(@Param('id', { schema: labIdSchema }) id: string) {
    return this.labs.findOne(id);
  }

  @Get(':id/manage')
  manage(
    @CurrentUser('lab') user: AuthUser,
    @Param('id', { schema: labIdSchema }) id: string,
  ) {
    return this.labs.manage(user, id);
  }

  @Put(':id/services')
  setServices(
    @CurrentUser('lab') user: AuthUser,
    @Param('id', { schema: labIdSchema }) id: string,
    @Body({ schema: servicesSchema }) dto: ServicesInput,
  ) {
    return this.labs.setServices(user, id, dto);
  }

  @Post(':id/results')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 3 },
    }),
  )
  sendResult(
    @CurrentUser('lab') user: AuthUser,
    @Param('id', { schema: labIdSchema }) id: string,
    @Body({ schema: resultSchema }) fields: ResultInput,
    @UploadedFile() file?: { buffer: Buffer },
  ) {
    return this.labs.sendResult(user, id, fields, file);
  }

  /** The patient allows this lab to send them results. */
  @Put(':id/allow')
  @HttpCode(204)
  allow(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: labIdSchema }) id: string,
  ) {
    return this.labs.allow(user, id);
  }

  @Delete(':id/allow')
  @HttpCode(204)
  withdraw(
    @CurrentUser('patient') user: AuthUser,
    @Param('id', { schema: labIdSchema }) id: string,
  ) {
    return this.labs.withdraw(user, id);
  }
}
