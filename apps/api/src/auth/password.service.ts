import { Injectable } from '@nestjs/common';
import argon2 from 'argon2';

@Injectable()
export class PasswordService {
  /** Checked when the email is unknown, so that case takes as long as a wrong password. */
  private readonly dummyHash = argon2.hash('carelink-dummy-password');

  hash(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  /** False for a wrong password, a missing hash or a malformed one. */
  async verify(
    password: string,
    hash: string | null | undefined,
  ): Promise<boolean> {
    if (!hash) {
      await argon2.verify(await this.dummyHash, password);
      return false;
    }
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }
}
