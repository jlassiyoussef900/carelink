import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { LabsController } from './labs.controller.js';
import { LabsService } from './labs.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [LabsController],
  providers: [LabsService],
})
export class LabsModule {}
