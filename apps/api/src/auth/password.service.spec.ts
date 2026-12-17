import { PasswordService } from './password.service.js';

/** Same hash as DEMO_PASSWORD_HASH in prisma/seed.ts (password CareLink123!). */
const SEED_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$tUGtbeblGRl9R4b57AEtnQ$VTI93PxP75vOcJKctx7+K2KSsGRSny9bBqqvxtnWLdI';

describe('PasswordService', () => {
  const passwords = new PasswordService();

  it('hashes with argon2id and verifies the right password only', async () => {
    const hash = await passwords.hash('correct horse');
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(passwords.verify('correct horse', hash)).resolves.toBe(true);
    await expect(passwords.verify('wrong horse', hash)).resolves.toBe(false);
  });

  it('accepts the demo accounts from the seed', async () => {
    await expect(passwords.verify('CareLink123!', SEED_HASH)).resolves.toBe(
      true,
    );
  });

  it('returns false when there is no hash or the hash is malformed', async () => {
    await expect(passwords.verify('anything', undefined)).resolves.toBe(false);
    await expect(passwords.verify('anything', 'not-a-hash')).resolves.toBe(
      false,
    );
  });
});
