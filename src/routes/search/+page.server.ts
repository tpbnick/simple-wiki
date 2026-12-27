import { searchPages, SearchError } from '$lib/db/index.js'
import { requireReadAccess } from '$lib/read-access.js'
import { enforceReadRateLimit } from '$lib/read-rate-limit.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = ({ url, locals, getClientAddress }) => {
  requireReadAccess(locals, { redirect: true, next: url.pathname })
  enforceReadRateLimit(getClientAddress, 'search')

  const q = url.searchParams.get('q') ?? ''
  if (!q.trim()) {
    return { q, results: [], searchError: null as string | null, canEdit: !!locals.user }
  }

  try {
    const results = searchPages(q, 30)
    return { q, results, searchError: null as string | null, canEdit: !!locals.user }
  } catch (err) {
    if (err instanceof SearchError) {
      return {
        q,
        results: [],
        searchError: 'Search is temporarily unavailable. Please try again.',
        canEdit: !!locals.user
      }
    }
    throw err
  }
}
