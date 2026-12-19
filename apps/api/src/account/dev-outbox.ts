import { Injectable, Logger } from '@nestjs/common';

export interface Mail {
  to: string;
  subject: string;
  text: string;
  link: string;
}

const KEPT = 20;
export const isProduction = () => process.env.NODE_ENV === 'production';

/**
 * We send no real email. Outside production the last messages are kept for the
 * page /dev/outbox: in memory only, because the links in them open accounts and
 * the database is shared.
 */
@Injectable()
export class DevOutbox {
  private readonly logger = new Logger(DevOutbox.name);
  private mails: (Mail & { sentAt: Date })[] = [];

  send(mail: Mail) {
    if (isProduction()) {
      this.logger.warn('No email service: a message was not sent');
      return;
    }
    this.mails = [{ ...mail, sentAt: new Date() }, ...this.mails].slice(
      0,
      KEPT,
    );
  }

  list() {
    return this.mails;
  }
}
