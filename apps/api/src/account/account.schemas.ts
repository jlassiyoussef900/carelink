import { z } from 'zod';
import { normalizeEmail } from '../auth/auth-user.js';

/** Same limits as when signing up. */
const newPassword = z.string().min(8).max(72);

export const forgotPasswordSchema = z.strictObject({
  email: z.string().max(254).transform(normalizeEmail).pipe(z.email()),
});
export type ForgotPassword = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.strictObject({
  /** 32 random bytes, as base64url. */
  token: z.string().regex(/^[\w-]{43}$/),
  password: newPassword,
});
export type ResetPassword = z.infer<typeof resetPasswordSchema>;

export const deleteAccountSchema = z.strictObject({
  password: z.string().min(1).max(72),
});
export type DeleteAccount = z.infer<typeof deleteAccountSchema>;
