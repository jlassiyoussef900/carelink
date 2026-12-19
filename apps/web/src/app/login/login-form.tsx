'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ErrorBox, Field, SubmitButton } from '@/components/form';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { safeNext } from '@/lib/safe-next';

export function LoginForm() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) router.replace(next);
  }, [loading, user, next, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await login(String(form.get('email')), String(form.get('password')));
      router.replace(next);
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : 'Something went wrong. Please try again.',
      );
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <ErrorBox message={error} />
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      <SubmitButton busy={busy} busyText="Signing in...">
        Log in
      </SubmitButton>
      <p className="mt-4 text-center text-sm">
        <Link
          href="/forgot-password"
          className="font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          Forgot your password?
        </Link>
      </p>
      <p className="mt-4 text-center text-sm text-zinc-600 dark:text-zinc-400">
        No account yet?{' '}
        <Link
          href="/register"
          className="font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          Sign up
        </Link>
      </p>
    </form>
  );
}
