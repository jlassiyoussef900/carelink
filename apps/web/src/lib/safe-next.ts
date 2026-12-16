/** Only internal paths, so `?next=` can't send someone to another site. */
export function safeNext(next: string | null, fallback = '/account'): string {
  if (
    !next ||
    !next.startsWith('/') ||
    next.startsWith('//') ||
    next.startsWith('/\\')
  ) {
    return fallback;
  }
  return next;
}
