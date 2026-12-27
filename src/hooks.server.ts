import { resolveSession, touchSession } from '$lib/db/index.js'
import { closeDatabaseConnection } from '$lib/db/connection.js'
import { extensionDisabledPageHtml } from '$lib/extensions/disabled-message.js'
import { findDisabledExtensionForPath, loadExtensions } from '$lib/extensions/server.js'
import { getConfiguredBackupLimitBytes, isPublicReadEnabled, validateServerEnv } from '$lib/env.js'
import { clearSessionCookie, SESSION_COOKIE_NAME, setSessionCookie } from '$lib/auth.js'
import {
  isPasswordChangeAllowedApi,
  isPasswordChangeAllowedPage,
  matchesPathPrefix,
  requiresLoginForWrite
} from '$lib/auth-guards.js'
import { applySecurityHeaders } from '$lib/security-headers.js'
import { applyReadingPrefsHtmlShell } from '$lib/reading-prefs.js'
import { applyWikiHtmlShell, resolveWikiTheme, WIKI_THEME_COOKIE } from '$lib/wiki-theme.js'
import { isDatabaseSwapInProgress } from '$lib/db/swap-lock.js'
import { databaseSwapInProgressHtml, prefersHtmlResponse } from '$lib/server/swap-response.js'
import { redirect } from '@sveltejs/kit'
import type { Handle } from '@sveltejs/kit/hooks'

const SESSION_TOUCH_INTERVAL_MS = 60 * 60 * 1000
const MAX_TOUCH_CACHE_ENTRIES = 10_000
const DEFAULT_MAX_REQUEST_BYTES = 4 * 1024 * 1024
const MAX_UPLOAD_REQUEST_BYTES = 52 * 1024 * 1024
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

const sessionLastTouch = new Map<string, number>()

// Validate paths before extensions open the database on startup.
if (!import.meta.env.VITEST) {
  validateServerEnv()
  process.once('sveltekit:shutdown', () => {
    closeDatabaseConnection()
  })
}

// Bundled extensions are compiled at build time and initialized before request handling.
loadExtensions()

function decodePathname(rawPathname: string): string {
  try {
    return decodeURI(rawPathname)
  } catch {
    return rawPathname
  }
}

function maxRequestBytesForRoute(pathname: string, method: string): number {
  if (method === 'POST' && matchesPathPrefix(pathname, '/api/admin/backup')) {
    return getConfiguredBackupLimitBytes()
  }
  if (method === 'POST' && matchesPathPrefix(pathname, '/api/upload')) {
    return MAX_UPLOAD_REQUEST_BYTES
  }
  return DEFAULT_MAX_REQUEST_BYTES
}

function isCrossOriginMutation(request: Request, url: URL): boolean {
  if (!MUTATING_METHODS.has(request.method)) return false

  const origin = request.headers.get('origin')
  if (origin && origin !== url.origin) return true

  const secFetchSite = request.headers.get('sec-fetch-site')
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return true
  }

  return false
}

function maybeTouchSession(sessionId: string, cookies: Parameters<typeof setSessionCookie>[0]) {
  const now = Date.now()
  const lastTouch = sessionLastTouch.get(sessionId)
  if (lastTouch && now - lastTouch < SESSION_TOUCH_INTERVAL_MS) return

  touchSession(sessionId)
  setSessionCookie(cookies, sessionId)

  if (sessionLastTouch.size >= MAX_TOUCH_CACHE_ENTRIES) {
    sessionLastTouch.clear()
  }
  sessionLastTouch.set(sessionId, now)
}

/**
 * Resolves the session, loads extensions, and guards admin write routes.
 */
export const handle: Handle = async ({ event, resolve }) => {
  const method = event.request.method
  const pathname = decodePathname(event.url.pathname)
  const isApiPath = matchesPathPrefix(pathname, '/api')

  if (isDatabaseSwapInProgress()) {
    if (prefersHtmlResponse(event.request, pathname)) {
      return applySecurityHeaders(
        new Response(databaseSwapInProgressHtml(), {
          status: 503,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Retry-After': '5'
          }
        })
      )
    }

    return applySecurityHeaders(
      new Response(JSON.stringify({ error: 'Database restore in progress' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '5' }
      })
    )
  }

  if (MUTATING_METHODS.has(method)) {
    const contentLengthHeader = event.request.headers.get('content-length')
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader)
      const limit = maxRequestBytesForRoute(pathname, method)
      if (Number.isFinite(contentLength) && contentLength > limit) {
        return applySecurityHeaders(
          new Response(JSON.stringify({ error: 'Request body too large' }), {
            status: 413,
            headers: { 'Content-Type': 'application/json' }
          })
        )
      }
    }

    if (isCrossOriginMutation(event.request, event.url)) {
      return applySecurityHeaders(
        new Response(JSON.stringify({ error: 'Cross-site request forbidden' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        })
      )
    }
  }

  const sessionId = event.cookies.get(SESSION_COOKIE_NAME)

  if (sessionId) {
    const user = resolveSession(sessionId)
    if (user) {
      event.locals.user = user
      if (!(pathname === '/logout' && method === 'POST')) {
        maybeTouchSession(sessionId, event.cookies)
      }

      if (user.mustChangePw && !isApiPath) {
        if (!isPasswordChangeAllowedPage(pathname, method)) {
          redirect(303, '/admin/change-password')
        }
      }
    } else {
      sessionLastTouch.delete(sessionId)
      clearSessionCookie(event.cookies)
    }
  }

  const disabledExtension = findDisabledExtensionForPath(pathname)
  if (disabledExtension) {
    if (!isPublicReadEnabled() && !event.locals.user) {
      if (isApiPath) {
        return applySecurityHeaders(
          new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          })
        )
      }
      redirect(303, `/login?next=${encodeURIComponent(event.url.pathname)}`)
    }

    if (isApiPath) {
      return applySecurityHeaders(
        new Response(
          JSON.stringify({ error: 'Extension disabled', name: disabledExtension.name }),
          {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
          }
        )
      )
    }

    return applySecurityHeaders(
      new Response(extensionDisabledPageHtml(disabledExtension.name), {
        status: 404,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      })
    )
  }

  if (event.locals.user?.mustChangePw && isApiPath && !isPasswordChangeAllowedApi(pathname)) {
    return applySecurityHeaders(
      new Response(JSON.stringify({ error: 'Password change required' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      })
    )
  }

  if (matchesPathPrefix(pathname, '/api/admin')) {
    if (!event.locals.user) {
      return applySecurityHeaders(
        new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        })
      )
    }
    if (!event.locals.user.isAdmin) {
      return applySecurityHeaders(
        new Response(JSON.stringify({ error: 'Admin access required' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        })
      )
    }
  }

  if (requiresLoginForWrite(pathname, method)) {
    if (!event.locals.user) {
      if (isApiPath) {
        return applySecurityHeaders(
          new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          })
        )
      }

      redirect(303, `/login?next=${encodeURIComponent(event.url.pathname)}`)
    }
  }

  const theme = resolveWikiTheme(event.cookies.get(WIKI_THEME_COOKIE))

  const response = await resolve(event, {
    transformPageChunk: ({ html }) =>
      applyReadingPrefsHtmlShell(applyWikiHtmlShell(html, theme), event.cookies)
  })
  return applySecurityHeaders(response)
}
