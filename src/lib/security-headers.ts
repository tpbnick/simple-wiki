import { usesSecureCookies } from '$lib/auth.js'

const HSTS_HEADER = 'max-age=31536000; includeSubDomains'
const EARLY_HTML_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"

/** Security headers applied to every HTML and API response (CSP is configured in vite.config.ts). */
export const SECURITY_HEADERS: Record<string, string> = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
}

if (usesSecureCookies()) {
  SECURITY_HEADERS['Strict-Transport-Security'] = HSTS_HEADER
}

/**
 * Applies shared security headers to a response.
 * Evaluates HSTS dynamically so runtime COOKIE_SECURE changes take effect,
 * and ensures early HTML responses that bypass SvelteKit resolve() still carry CSP.
 * @param response - Response returned from hooks or SvelteKit resolve().
 */
export function applySecurityHeaders(response: Response): Response {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (name === 'Strict-Transport-Security') continue
    response.headers.set(name, value)
  }

  if (usesSecureCookies()) {
    response.headers.set('Strict-Transport-Security', HSTS_HEADER)
  } else {
    response.headers.delete('Strict-Transport-Security')
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('text/html') && !response.headers.has('content-security-policy')) {
    response.headers.set('Content-Security-Policy', EARLY_HTML_CSP)
  }

  return response
}
