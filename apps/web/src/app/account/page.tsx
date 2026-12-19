'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RequireAuth } from '@/components/require-auth';
import { useAuth } from '@/lib/auth-context';

function AccountView() {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;

  const needsDoctorProfile =
    user.roles.includes('doctor') && !user.hasDoctorProfile;

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
      <h1 className="mb-2 text-2xl font-semibold">
        Hello, {user.firstName} {user.lastName}
      </h1>
      <p className="mb-6 text-zinc-600 dark:text-zinc-400">
        Logged in as {user.email} · {user.roles.join(', ')}
      </p>
      {needsDoctorProfile && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
          <Link href="/doctor/profile" className="font-medium underline">
            Complete your doctor profile
          </Link>{' '}
          so patients can find you.
        </div>
      )}
      {user.roles.includes('doctor') && (
        <p className="mb-6">
          <Link href="/doctor/dashboard" className="font-medium underline">
            Open my appointments
          </Link>
        </p>
      )}
      {user.roles.includes('secretary') && (
        <p className="mb-6">
          <Link href="/secretary" className="font-medium underline">
            Open the front desk
          </Link>
        </p>
      )}
      {user.roles.includes('pharmacist') && (
        <p className="mb-6">
          <Link href="/pharmacy" className="font-medium underline">
            Open my pharmacy
          </Link>
        </p>
      )}
      {user.roles.includes('admin') && (
        <p className="mb-6">
          <Link href="/admin" className="font-medium underline">
            Open the administration
          </Link>
        </p>
      )}
      {user.roles.includes('patient') && (
        <p className="mb-6">
          <Link href="/patient/record" className="font-medium underline">
            My medical record
          </Link>
        </p>
      )}
      {user.roles.includes('patient') && (
        <p className="mb-6">
          <Link href="/patient/family" className="font-medium underline">
            My family
          </Link>
        </p>
      )}
      <p className="mb-6">
        <Link href="/notifications" className="font-medium underline">
          My notifications
        </Link>
      </p>
      <button
        onClick={handleLogout}
        className="rounded-lg border border-zinc-300 px-4 py-2 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
      >
        Log out
      </button>
    </main>
  );
}

export default function AccountPage() {
  return (
    <RequireAuth>
      <AccountView />
    </RequireAuth>
  );
}
