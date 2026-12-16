'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/lib/auth-context';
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

  if (loading || !user) return <PageMessage>Loading...</PageMessage>;
  if (roles && !roles.some((role) => user.roles.includes(role))) {
    return <PageMessage>You don&apos;t have access to this page.</PageMessage>;
  }
  return <>{children}</>;
}
