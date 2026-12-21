'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ErrorBox, Field, SubmitButton } from '@/components/form';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { link } from '@/lib/doctor-theme';
import { afterLogin } from '@/lib/home-of';

export function LoginForm() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) router.replace(afterLogin(user, next));
  }, [loading, user, next, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = event.currentTarget;
    const form = new FormData(fields);
    setBusy(true);
    setError(null);
    try {
      // The effect above then opens the next page.
      await login(String(form.get('email')), String(form.get('password')));
      // Next.js keeps this page in memory: leave nothing for the next person.
      fields.reset();
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : 'Une erreur est survenue. Réessayez dans un instant.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <ErrorBox message={error} />
      <Field label="E-mail" name="email" type="email" autoComplete="email" required />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      <SubmitButton busy={busy} busyText="Connexion…">
        Se connecter
      </SubmitButton>
      <p className="mt-4 text-center text-sm">
        <Link
          href="/forgot-password"
          className={link}
        >
          Mot de passe oublié ?
        </Link>
      </p>
      <p className="mt-4 text-center text-sm">
        Pas encore de compte ?{' '}
        <Link
          href="/register"
          className={link}
        >
          Créer un compte
        </Link>
      </p>
    </form>
  );
}
