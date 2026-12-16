/**
 * Only internal paths, so `?next=` can't send someone to another site.
 * Browsers read `\` as `/` and remove tabs and newlines, so `/<tab>/evil.com`
 * would become `//evil.com`. Refuse those characters anywhere.
 */
export function safeNext(next: string | null, fallback = '/account'): string {
  return next && /^\/(?![/\\])[^\\\x00-\x1f]*$/.test(next) ? next : fallback;
}
