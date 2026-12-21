import {
  Controller,
  Get,
  Header,
  NotFoundException,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { DevOutbox, isProduction } from './dev-outbox.js';

const LOCAL = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

/** Only for development, and only from the computer the API runs on. */
@Controller('dev/outbox')
export class DevOutboxController {
  constructor(private readonly outbox: DevOutbox) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(@Req() req: Request) {
    if (isProduction() || !LOCAL.includes(req.socket.remoteAddress ?? '')) {
      throw new NotFoundException();
    }
    return this.outbox.list();
  }
}
