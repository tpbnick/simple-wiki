import { fail, redirect, type Cookies } from '@sveltejs/kit'
import {
  createSession,
  destroyOtherSessions,
  getUserByName,
  setUserPassword
} from '$lib/db/index.js'
import {
  hashPasswordAsync,
  passwordExceedsMaxBytes,
  setSessionCookie,
  verifyPasswordAsync
} from '$lib/auth.js'
import { checkRateLimit, rateLimitRetryAfterSeconds } from '$lib/rate-limit.js'

const PASSWORD_CHANGE_LIMIT = 8
const PASSWORD_CHANGE_WINDOW_MS = 15 * 60 * 1000

export type ChangePasswordActionResult =
  { ok: true } | { ok: false; status: 400 | 401 | 429; error: string }

/**
 * Shared server-side password change handler used by both `/admin/change-password`
 * and the in-dashboard `/admin?/changePassword` modal.
 */
export async function executeChangePassword(params: {
  request: Request
  locals: App.Locals
  cookies: Cookies
  getClientAddress: () => string
}): Promise<ChangePasswordActionResult> {
  const { request, locals, cookies, getClientAddress } = params
  if (!locals.user) redirect(303, '/login')

  const rateKey = `change-password:${getClientAddress()}`
  if (!checkRateLimit(rateKey, PASSWORD_CHANGE_LIMIT, PASSWORD_CHANGE_WINDOW_MS)) {
    const retryAfter = rateLimitRetryAfterSeconds(rateKey)
    return {
      ok: false,
      status: 429,
      error: `Too many attempts. Try again in ${retryAfter || 60} seconds.`
    }
  }

  const userRateKey = `change-password:user:${locals.user.id}`
  if (!checkRateLimit(userRateKey, PASSWORD_CHANGE_LIMIT, PASSWORD_CHANGE_WINDOW_MS)) {
    const retryAfter = rateLimitRetryAfterSeconds(userRateKey)
    return {
      ok: false,
      status: 429,
      error: `Too many attempts. Try again in ${retryAfter || 60} seconds.`
    }
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return { ok: false, status: 400, error: 'Invalid form submission' }
  }

  const currentPassword = String(formData.get('current') ?? '')
  const newPassword = String(formData.get('next_password') ?? '')
  const confirmPassword = String(formData.get('confirm') ?? '')

  if (!newPassword || newPassword.length < 8) {
    return { ok: false, status: 400, error: 'Password must be at least 8 characters' }
  }

  if (passwordExceedsMaxBytes(newPassword)) {
    return { ok: false, status: 400, error: 'Password is too long' }
  }

  if (newPassword !== confirmPassword) {
    return { ok: false, status: 400, error: 'Passwords do not match' }
  }

  if (!locals.user.mustChangePw) {
    const user = getUserByName(locals.user.username)

    if (
      !user ||
      passwordExceedsMaxBytes(currentPassword) ||
      !(await verifyPasswordAsync(currentPassword, user.password_hash))
    ) {
      return { ok: false, status: 401, error: 'Current password is incorrect' }
    }
  }

  setUserPassword(locals.user.id, await hashPasswordAsync(newPassword))
  destroyOtherSessions(locals.user.id)
  const rotatedSessionId = createSession(locals.user.id)
  setSessionCookie(cookies, rotatedSessionId)
  return { ok: true }
}

/** Convenience wrapper returning a SvelteKit `fail(...)` payload with a custom error field name. */
export function failChangePassword<T extends string>(
  result: Extract<ChangePasswordActionResult, { ok: false }>,
  field: T
) {
  return fail(result.status, { [field]: result.error } as Record<T, string>)
}
