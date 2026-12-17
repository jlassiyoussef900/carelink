import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthUser } from '../common/current-user.js';
import { NotificationsService } from './notifications.service.js';

const markReadSchema = z.strictObject({
  ids: z.array(z.uuid()).min(1).max(100),
});

/** Everyone only reaches their own notifications. */
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.notifications.list(user.id);
  }

  @Post('read')
  @HttpCode(204)
  markRead(
    @CurrentUser() user: AuthUser,
    @Body({ schema: markReadSchema }) { ids }: z.infer<typeof markReadSchema>,
  ) {
    return this.notifications.markRead(user.id, ids);
  }
}
