const SAFE_PATH_PATTERN = /^\/[A-Za-z0-9/._%-]*$/
const SAFE_ASCII_PATTERN = /^[\x20-\x7e]+$/

/**
 * Returns a safe same-origin redirect path, blocking open redirects and non-ASCII headers.
 * @param next - Requested redirect target from a query parameter or form field.
 * @param fallback - Path to use when next is missing or unsafe.
 */
export function safeRedirectPath(next: string, fallback = '/'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) {
    return fallback
  }

  if (next.includes('..') || !SAFE_ASCII_PATTERN.test(next)) return fallback

  const [pathname] = next.split(/[?#]/)
  if (!SAFE_PATH_PATTERN.test(pathname)) return fallback

  return next
}
