import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AppointmentNotifications } from './appointment-notifications.js';

@Module({
  imports: [PrismaModule],
  providers: [AppointmentNotifications],
})
export class NotificationsModule {}
