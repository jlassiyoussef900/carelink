import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { PasswordService } from '../auth/password.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ForgotPassword, ResetPassword } from './account.schemas.js';
import { DevOutbox } from './dev-outbox.js';

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/** Login tokens count in whole seconds, so a login right after still works. */
const thisSecond = () => new Date(Math.floor(Date.now() / 1000) * 1000);

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly outbox: DevOutbox,
  ) {}

  /**
   * One query whether the account exists or not, so neither the answer nor the
   * time it takes says so. At most 5 open links an hour.
   */
  async request({ email }: ForgotPassword) {
    const token = randomBytes(32).toString('base64url');
    const [user] = await this.prisma.$queryRaw<{ firstName: string }[]>`
      WITH target AS (
        SELECT id, first_name FROM users
        WHERE email = ${email} AND status = 'active'
          AND (
            SELECT count(*) FROM password_resets
            WHERE user_id = users.id AND created_at > now() - interval '1 hour'
          ) < 5
      ), added AS (
        INSERT INTO password_resets (token_hash, user_id, expires_at)
        SELECT ${hashToken(token)}, id, now() + interval '30 minutes' FROM target
        RETURNING user_id
      )
      SELECT first_name AS "firstName" FROM target JOIN added ON user_id = id`;
    if (!user) return;
    const web = process.env.WEB_ORIGIN ?? 'http://localhost:3000';
    this.outbox.send({
      to: email,
      subject: 'Choisissez un nouveau mot de passe',
      text: `Bonjour ${user.firstName}, ce lien fonctionne une fois, pendant 30 minutes. Si vous n’avez rien demandé, ignorez ce message.`,
      // After "#", so the token never reaches a server log.
      link: `${web}/reset-password#token=${token}`,
    });
  }

  async reset({ token, password }: ResetPassword) {
    const passwordHash = await this.passwords.hash(password);
    await this.prisma.$transaction(
      async (tx) => {
        // Deleting it is what makes it work only once, also for two at a time.
        const [link] = await tx.$queryRaw<{ userId: string }[]>`
          DELETE FROM password_resets
          WHERE token_hash = ${hashToken(token)} AND expires_at > now()
          RETURNING user_id AS "userId"`;
        const changed =
          link &&
          (await tx.user.updateMany({
            where: { id: link.userId, status: 'active' },
            data: { passwordHash, sessionsValidFrom: thisSecond() },
          }));
        if (!link || !changed?.count) {
          throw new BadRequestException(
            'Ce lien ne fonctionne plus. Demandez-en un nouveau',
          );
        }
        await tx.passwordReset.deleteMany({ where: { userId: link.userId } });
        await tx.auditLog.create({
          data: {
            actorId: link.userId,
            action: 'account.password_reset',
            resourceType: 'user',
            resourceId: link.userId,
          },
        });
      },
      // Neon can need a few seconds to wake up.
      { maxWait: 10_000, timeout: 10_000 },
    );
  }
}
