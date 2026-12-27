import { error, redirect } from '@sveltejs/kit'
import { destroySession } from '$lib/db/index.js'
import { clearSessionCookie, SESSION_COOKIE_NAME } from '$lib/auth.js'
import type { RequestHandler } from './$types'

export const POST: RequestHandler = ({ cookies, request, url }) => {
  if (request && url) {
    const origin = request.headers.get('origin')
    if (origin && origin !== url.origin) {
      error(403, 'Cross-site request forbidden')
    }
    const secFetchSite = request.headers.get('sec-fetch-site')
    if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
      error(403, 'Cross-site request forbidden')
    }
  }

  const sessionId = cookies.get(SESSION_COOKIE_NAME)
  if (sessionId) {
    destroySession(sessionId)
  }
  clearSessionCookie(cookies)
  redirect(303, '/')
}
