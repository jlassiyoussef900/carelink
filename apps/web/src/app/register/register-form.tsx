'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ErrorBox, Field, SubmitButton } from '@/components/form';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { RegisterInput } from '@/lib/types';

type Errors = Partial<
  Record<'firstName' | 'lastName' | 'email' | 'password' | 'confirm', string>
>;

function validate(form: FormData): Errors {
  const errors: Errors = {};
  const text = (key: string) => String(form.get(key) ?? '').trim();
  if (!text('firstName')) errors.firstName = 'First name is required';
  if (!text('lastName')) errors.lastName = 'Last name is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text('email'))) {
    errors.email = 'Enter a valid email address';
  }
  const password = String(form.get('password') ?? '');
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (password.length > 72) {
    errors.password = 'Password must be at most 72 characters';
  }
  if (form.get('confirm') !== password) errors.confirm = 'Passwords do not match';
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
    if (!loading && user) router.replace('/account');
  }, [loading, user, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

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
      router.replace('/account');
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : 'Something went wrong. Please try again.',
      );
      setBusy(false);
    }
  }

  const roleButton = (value: RegisterInput['role'], label: string) => (
    <button
      type="button"
      aria-pressed={role === value}
      onClick={() => setRole(value)}
      className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium aria-pressed:border-teal-700 aria-pressed:bg-teal-50 aria-pressed:text-teal-800 dark:border-zinc-700 dark:aria-pressed:bg-teal-950 dark:aria-pressed:text-teal-300"
    >
      {label}
    </button>
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <ErrorBox message={error} />
      <fieldset className="mb-4">
        <legend className="mb-1 block text-sm font-medium">I am a</legend>
        <div className="flex gap-2">
          {roleButton('patient', 'Patient')}
          {roleButton('doctor', 'Doctor')}
        </div>
        {role === 'doctor' && (
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            After signing up you will complete your professional profile. An
            administrator verifies it before patients can book.
          </p>
        )}
      </fieldset>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field
          label="First name"
          name="firstName"
          autoComplete="given-name"
          error={errors.firstName}
        />
        <Field
          label="Last name"
          name="lastName"
          autoComplete="family-name"
          error={errors.lastName}
        />
      </div>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        error={errors.email}
      />
      <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        error={errors.password}
      />
      <Field
        label="Confirm password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={errors.confirm}
      />
      <SubmitButton busy={busy} busyText="Creating account...">
        Create account
      </SubmitButton>
      <p className="mt-4 text-center text-sm text-zinc-600 dark:text-zinc-400">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
