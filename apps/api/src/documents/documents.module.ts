import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { DocumentReader } from './document-reader.js';
import {
  DoctorDocumentsController,
  DocumentsController,
} from './documents.controller.js';
import { DocumentsService } from './documents.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [DocumentsController, DoctorDocumentsController],
  providers: [DocumentsService, DocumentReader],
})
export class DocumentsModule {}
