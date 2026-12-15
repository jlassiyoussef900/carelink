import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/** Import this in every feature module that needs the database. */
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
