import { redirect, fail } from '@sveltejs/kit'
import {
  getUserByName,
  createSession,
  destroyOtherSessions,
  destroySession,
  upgradeUserPasswordHash
} from '$lib/db/index.js'
import {
  verifyPasswordAsync,
  setSessionCookie,
  hashPassword,
  hashPasswordAsync,
  needsPasswordRehash,
  passwordExceedsMaxBytes,
  SESSION_COOKIE_NAME
} from '$lib/auth.js'
import { safeRedirectPath } from '$lib/safe-redirect.js'
import { checkRateLimit, rateLimitRetryAfterSeconds, resetRateLimit } from '$lib/rate-limit.js'
import type { PageServerLoad, Actions } from './$types'

const LOGIN_LIMIT = 8
const LOGIN_WINDOW_MS = 15 * 60 * 1000
const MAX_USERNAME_LENGTH = 128
/** Always compared so missing usernames take similar time to verify. */
const LOGIN_TIMING_GUARD_HASH = hashPassword('login-timing-guard')

export const load: PageServerLoad = ({ locals, url }) => {
  const nextPath = safeRedirectPath(url.searchParams.get('next') ?? '/')
  if (locals.user) redirect(303, nextPath)
  return { next: nextPath }
}

export const actions: Actions = {
  default: async ({ request, cookies, getClientAddress }) => {
    const clientIp = getClientAddress()
    const rateKey = `login:${clientIp}`

    if (!checkRateLimit(rateKey, LOGIN_LIMIT, LOGIN_WINDOW_MS)) {
      const retryAfter = rateLimitRetryAfterSeconds(rateKey)
      return fail(429, {
        error: `Too many login attempts. Try again in ${retryAfter || 60} seconds.`
      })
    }

    let formData: FormData
    try {
      formData = await request.formData()
    } catch {
      return fail(400, { error: 'Invalid form submission' })
    }

    const rawUsername = String(formData.get('username') ?? '').trim()
    const username = rawUsername.slice(0, MAX_USERNAME_LENGTH)
    const password = String(formData.get('password') ?? '')
    const nextPath = safeRedirectPath(String(formData.get('next') ?? '/'))

    const ipUserRateKey = username ? `login:ip-user:${clientIp}:${username.toLowerCase()}` : null
    if (ipUserRateKey && !checkRateLimit(ipUserRateKey, LOGIN_LIMIT, LOGIN_WINDOW_MS)) {
      const retryAfter = rateLimitRetryAfterSeconds(ipUserRateKey)
      return fail(429, {
        error: `Too many login attempts. Try again in ${retryAfter || 60} seconds.`
      })
    }

    const user = rawUsername.length <= MAX_USERNAME_LENGTH ? getUserByName(username) : null
    const passwordTooLong = passwordExceedsMaxBytes(password)
    const passwordValid = passwordTooLong
      ? (await verifyPasswordAsync('invalid', LOGIN_TIMING_GUARD_HASH), false)
      : await verifyPasswordAsync(password, user?.password_hash ?? LOGIN_TIMING_GUARD_HASH)

    if (!user || !passwordValid) {
      return fail(401, { error: 'Invalid username or password', username })
    }

    if (needsPasswordRehash(user.password_hash)) {
      upgradeUserPasswordHash(user.id, await hashPasswordAsync(password))
    }

    if (ipUserRateKey) resetRateLimit(ipUserRateKey)

    const previousSessionId = cookies.get(SESSION_COOKIE_NAME)
    if (previousSessionId) {
      destroySession(previousSessionId)
    }

    const sessionId = createSession(user.id)
    destroyOtherSessions(user.id, sessionId)
    setSessionCookie(cookies, sessionId)

    redirect(303, user.must_change_pw ? '/admin/change-password' : nextPath)
  }
}
