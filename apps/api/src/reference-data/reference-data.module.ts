import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ReferenceDataController } from './reference-data.controller.js';

@Module({
  imports: [PrismaModule],
  controllers: [ReferenceDataController],
})
export class ReferenceDataModule {}
