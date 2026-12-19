import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { QueueNotifications } from './queue-notifications.js';
import { WaitingRoomController } from './waiting-room.controller.js';
import { WaitingRoomService } from './waiting-room.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [WaitingRoomController],
  providers: [WaitingRoomService, QueueNotifications],
})
export class WaitingRoomModule {}
