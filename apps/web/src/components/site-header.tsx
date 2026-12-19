'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <Link
          href="/"
          className="text-lg font-semibold text-teal-700 dark:text-teal-400"
        >
          CareLink
        </Link>
        {!loading && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <Link href="/doctors" className="hover:underline">
              Trouver un médecin
            </Link>
            <Link href="/medicines" className="hover:underline">
              Médicaments
            </Link>
            <Link href="/pharmacies" className="hover:underline">
              Pharmacies
            </Link>
            {user ? (
              <>
                {user.roles.includes('patient') && (
                  <Link
                    href="/patient/appointments"
                    className="hover:underline"
                  >
                    Mes rendez-vous
                  </Link>
                )}
                {user.roles.includes('patient') && (
                  <Link href="/patient/record" className="hover:underline">
                    Mon dossier
                  </Link>
                )}
                {user.roles.includes('patient') && (
                  <Link href="/patient/treatments" className="hover:underline">
                    Mes traitements
                  </Link>
                )}
                {user.roles.includes('patient') && (
                  <Link href="/patient/documents" className="hover:underline">
                    Mes documents
                  </Link>
                )}
                {user.roles.includes('patient') && (
                  <Link href="/patient/family" className="hover:underline">
                    Ma famille
                  </Link>
                )}
                {user.roles.includes('pharmacist') && (
                  <Link href="/pharmacy" className="hover:underline">
                    Ma pharmacie
                  </Link>
                )}
                {user.roles.includes('admin') && (
                  <Link href="/admin" className="hover:underline">
                    Administration
                  </Link>
                )}
                <Link href="/account" className="hover:underline">
                  {user.firstName} {user.lastName}
                </Link>
                <button
                  onClick={handleLogout}
                  className="rounded-lg border border-zinc-300 px-3 py-1 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="hover:underline">
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-teal-700 px-3 py-1 text-white hover:bg-teal-800"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
