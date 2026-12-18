import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AppointmentReminders } from './appointment-reminders.js';
import { SlotFreedNotifications } from './slot-freed.js';

@Module({
  imports: [PrismaModule],
  providers: [AppointmentReminders, SlotFreedNotifications],
})
export class RemindersModule {}
