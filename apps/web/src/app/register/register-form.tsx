'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { ErrorBox, Field, SubmitButton } from '@/components/form';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { link } from '@/lib/doctor-theme';
import { homeOf } from '@/lib/home-of';
import type { RegisterInput } from '@/lib/types';

type Errors = Partial<
  Record<'firstName' | 'lastName' | 'email' | 'password' | 'confirm', string>
>;

function validate(form: FormData): Errors {
  const errors: Errors = {};
  const text = (key: string) => String(form.get(key) ?? '').trim();
  if (!text('firstName')) errors.firstName = 'Écrivez votre prénom';
  if (!text('lastName')) errors.lastName = 'Écrivez votre nom';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text('email'))) {
    errors.email = 'Écrivez une adresse e-mail valide';
  }
  const password = String(form.get('password') ?? '');
  if (password.length < 8) {
    errors.password = 'Le mot de passe doit avoir au moins 8 caractères';
  } else if (password.length > 72) {
    errors.password = 'Le mot de passe doit avoir au plus 72 caractères';
  }
  if (form.get('confirm') !== password) {
    errors.confirm = 'Les deux mots de passe sont différents';
  }
  return errors;
}

export function RegisterForm() {
  const { user, loading, register } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<RegisterInput['role']>('patient');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) router.replace(homeOf(user));
  }, [loading, user, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const found = validate(form);
    // Drawn at once, so the first wrong field is marked when it gets the focus:
    // screen readers then read its error.
    flushSync(() => setErrors(found));
    if (Object.keys(found).length > 0) {
      formElement.querySelector<HTMLElement>('[aria-invalid]')?.focus();
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await register({
        email: String(form.get('email')).trim(),
        password: String(form.get('password')),
        firstName: String(form.get('firstName')).trim(),
        lastName: String(form.get('lastName')).trim(),
        phone: String(form.get('phone') ?? '').trim() || undefined,
        role,
      });
      // The effect above then opens the first page.
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : 'Une erreur est survenue. Réessayez dans un instant.',
      );
      setBusy(false);
    }
  }

  const roleButton = (value: RegisterInput['role'], label: string) => (
    <button
      type="button"
      aria-pressed={role === value}
      onClick={() => setRole(value)}
      className="min-h-12 flex-1 rounded-[14px] border border-[#7D8A84] px-3 font-semibold aria-pressed:border-2 aria-pressed:border-[#08513A] aria-pressed:bg-[#D9EBDF] aria-pressed:text-[#08513A]"
    >
      {label}
    </button>
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <ErrorBox message={error} />
      <fieldset className="mb-4">
        <legend className="mb-1 block font-semibold">Je suis</legend>
        <div className="flex gap-2">
          {roleButton('patient', 'Patient')}
          {roleButton('doctor', 'Médecin')}
        </div>
        {role === 'doctor' && (
          <p className="mt-2 text-sm">
            Vous compléterez ensuite votre profil professionnel. Un
            administrateur le vérifie avant que les patients puissent réserver.
          </p>
        )}
      </fieldset>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field
          label="Prénom"
          name="firstName"
          autoComplete="given-name"
          error={errors.firstName}
        />
        <Field
          label="Nom"
          name="lastName"
          autoComplete="family-name"
          error={errors.lastName}
        />
      </div>
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        error={errors.email}
      />
      <Field label="Téléphone (facultatif)" name="phone" type="tel" autoComplete="tel" />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="new-password"
        error={errors.password}
      />
      <Field
        label="Mot de passe, encore une fois"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={errors.confirm}
      />
      <SubmitButton busy={busy} busyText="Création…">
        Créer mon compte
      </SubmitButton>
      <p className="mt-4 text-center text-sm">
        Vous avez déjà un compte ?{' '}
        <Link
          href="/login"
          className={link}
        >
          Se connecter
        </Link>
      </p>
    </form>
  );
}
