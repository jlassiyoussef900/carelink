'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/lib/auth-context';
import { cardTitle, page } from '@/lib/doctor-theme';
import type { Role } from '@/lib/types';
import { PageMessage } from './form';

/** For comfort only: the API refuses the data anyway. */
export function RequireAuth({
  roles,
  children,
}: {
  roles?: Role[];
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(
        `/login?next=${encodeURIComponent(window.location.pathname)}`,
      );
    }
  }, [loading, user, router]);

  if (loading || !user) return <PageMessage>Chargement…</PageMessage>;
  if (roles && !roles.some((role) => user.roles.includes(role))) {
    return (
      <main className={`${page} flex items-center justify-center p-8`}>
        <h1 className={cardTitle}>Vous n’avez pas accès à cette page.</h1>
      </main>
    );
  }
  return <>{children}</>;
}
