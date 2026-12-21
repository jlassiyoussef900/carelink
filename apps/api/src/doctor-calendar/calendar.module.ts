import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CalendarController } from './calendar.controller.js';
import { CalendarService } from './calendar.service.js';
import { SecretaryCalendarController } from './secretary-calendar.controller.js';
import { SecretaryCalendarService } from './secretary-calendar.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [CalendarController, SecretaryCalendarController],
  providers: [CalendarService, SecretaryCalendarService],
})
export class CalendarModule {}
