import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  type AuthUser,
  authUserSelect,
  normalizeEmail,
  toAuthUser,
} from './auth-user.js';
import type { Register } from './auth.schemas.js';
import { PasswordService } from './password.service.js';

const INVALID_CREDENTIALS = 'E-mail ou mot de passe incorrect';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
  ) {}

  /** Creates the account. A patient also gets an empty patient profile, in the same transaction. */
  async register(dto: Register): Promise<AuthUser> {
    const passwordHash = await this.passwords.hash(dto.password);
    try {
      const row = await this.prisma.user.create({
        data: {
          email: normalizeEmail(dto.email),
          passwordHash,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          phone: dto.phone?.trim() || null,
          roles: { create: { role: dto.role } },
          patientProfile: dto.role === 'patient' ? { create: {} } : undefined,
        },
        select: authUserSelect,
      });
      return toAuthUser({ ...row, email: normalizeEmail(dto.email) });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Un compte existe déjà avec cet e-mail');
      }
      throw error;
    }
  }

  /** The user for a correct email and password; the same 401 for every failure. */
  async validateCredentials(
    email: string,
    password: string,
  ): Promise<AuthUser> {
    const row = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
      select: { ...authUserSelect, passwordHash: true },
    });
    // Checked even when the email is unknown, so the timing doesn't reveal it.
    const passwordOk = await this.passwords.verify(
      password,
      row?.passwordHash ?? undefined,
    );
    if (!row?.email || !passwordOk || row.status !== 'active') {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    return toAuthUser({ ...row, email: row.email });
  }

  /**
   * Reloaded on every request, so a suspension or role change applies at once.
   * `issuedAt` is the token's `iat`, in seconds: a password reset ends the
   * sessions opened before it.
   */
  async findActiveUser(id: string, issuedAt = 0): Promise<AuthUser | null> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: { ...authUserSelect, sessionsValidFrom: true },
    });
    if (!row?.email || row.status !== 'active') return null;
    const validFrom = row.sessionsValidFrom?.getTime() ?? 0;
    if (issuedAt * 1000 < validFrom) return null;
    return toAuthUser({ ...row, email: row.email });
  }

  issueToken(userId: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId });
  }
}
