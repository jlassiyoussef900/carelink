import { z } from 'zod';

const email = z
  .string('Écrivez votre adresse e-mail')
  .trim()
  .max(254)
  .pipe(z.email('Écrivez une adresse e-mail valide'));
const name = (error: string) => z.string(error).trim().min(1, error).max(100);

export const loginSchema = z.strictObject({
  email,
  password: z
    .string('Écrivez votre mot de passe')
    .min(1, 'Écrivez votre mot de passe')
    .max(72),
});
export type Login = z.infer<typeof loginSchema>;

export const registerSchema = z.strictObject({
  email,
  password: z
    .string('Choisissez un mot de passe')
    .min(8, 'Le mot de passe doit avoir au moins 8 caractères')
    .max(72, 'Le mot de passe doit avoir au plus 72 caractères'),
  firstName: name('Écrivez votre prénom'),
  lastName: name('Écrivez votre nom'),
  phone: z.string().trim().max(30).nullish(),
  /** Admin, secretary and pharmacist accounts are never self-registered. */
  role: z.enum(['patient', 'doctor'], 'Choisissez patient ou médecin'),
});
export type Register = z.infer<typeof registerSchema>;
