import { describe, expect, it } from 'vitest'
import { handle } from './hooks.server.js'
import {
  beginDatabaseBackup,
  beginDatabaseImport,
  endDatabaseBackup,
  endDatabaseImport,
  resetDatabaseSwapLockForTests
} from '$lib/db/swap-lock.js'
import { openDatabase } from '$lib/db/connection.js'
import { setExtensionEnabled } from '$lib/db/extension-settings.js'
import { installTempWikiEnv } from '$lib/test/db-env.js'

installTempWikiEnv('wiki-hooks-')

function mockEvent(
  overrides: {
    pathname?: string
    method?: string
    accept?: string
    user?: App.Locals['user']
  } = {}
) {
  const pathname = overrides.pathname ?? '/wiki/home'
  const url = new URL(`http://localhost${pathname}`)
  const headers = new Headers()
  if (overrides.accept) headers.set('accept', overrides.accept)

  return {
    url,
    request: new Request(url, { method: overrides.method ?? 'GET', headers }),
    cookies: {
      get: () => undefined,
      delete: () => undefined
    },
    locals: {
      user: overrides.user
    } satisfies App.Locals
  } as unknown as Parameters<typeof handle>[0]['event']
}

describe('hooks handle', () => {
  it('returns HTML 503 during database restore for page navigations', async () => {
    resetDatabaseSwapLockForTests()
    beginDatabaseImport()

    try {
      const response = await handle({
        event: mockEvent({ accept: 'text/html' }),
        resolve: async () => new Response('ok')
      })

      expect(response.status).toBe(503)
      expect(response.headers.get('content-type')).toContain('text/html')
      expect(await response.text()).toContain('Database restore in progress')
    } finally {
      endDatabaseImport()
      resetDatabaseSwapLockForTests()
    }
  })

  it('returns JSON 503 during database restore for API requests', async () => {
    resetDatabaseSwapLockForTests()
    beginDatabaseImport()

    try {
      const response = await handle({
        event: mockEvent({ pathname: '/api/pages/home', accept: 'application/json' }),
        resolve: async () => new Response('ok')
      })

      expect(response.status).toBe(503)
      expect(response.headers.get('content-type')).toContain('application/json')
    } finally {
      endDatabaseImport()
      resetDatabaseSwapLockForTests()
    }
  })

  it('blocks unauthenticated admin API requests', async () => {
    resetDatabaseSwapLockForTests()

    const response = await handle({
      event: mockEvent({ pathname: '/api/admin/backup', method: 'GET' }),
      resolve: async () => new Response('ok')
    })

    expect(response.status).toBe(401)
  })

  it('blocks non-admin users from admin API requests', async () => {
    resetDatabaseSwapLockForTests()

    const response = await handle({
      event: mockEvent({
        pathname: '/api/admin/backup',
        method: 'GET',
        user: {
          id: 2,
          username: 'editor',
          isAdmin: false,
          mustChangePw: false
        }
      }),
      resolve: async () => new Response('ok')
    })

    expect(response.status).toBe(403)
  })

  it('blocks read APIs while the user must change their password', async () => {
    resetDatabaseSwapLockForTests()

    const response = await handle({
      event: mockEvent({
        pathname: '/api/pages/home',
        method: 'GET',
        user: {
          id: 1,
          username: 'admin',
          isAdmin: true,
          mustChangePw: true
        }
      }),
      resolve: async () => new Response('ok')
    })

    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({ error: 'Password change required' })
  })

  it('returns 404 for disabled extension API paths', async () => {
    resetDatabaseSwapLockForTests()
    openDatabase()
    setExtensionEnabled('family-tree', false)

    const response = await handle({
      event: mockEvent({ pathname: '/api/family-tree', method: 'POST' }),
      resolve: async () => new Response('ok')
    })

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'Extension disabled', name: 'Family Tree' })
  })

  it('says the extension is disabled for its HTML routes', async () => {
    resetDatabaseSwapLockForTests()
    openDatabase()
    setExtensionEnabled('family-tree', false)

    const response = await handle({
      event: mockEvent({ pathname: '/family-tree' }),
      resolve: async () => new Response('ok')
    })

    expect(response.status).toBe(404)
    expect(response.headers.get('content-type')).toContain('text/html')
    expect(await response.text()).toContain(
      'Family Tree extension is disabled - enable in admin settings'
    )
    expect(response.headers.get('content-security-policy')).toBeTruthy()
  })

  it('blocks percent-encoded disabled extension URLs', async () => {
    resetDatabaseSwapLockForTests()
    openDatabase()
    setExtensionEnabled('family-tree', false)

    const apiResponse = await handle({
      event: mockEvent({ pathname: '/api/%66amily-tree', method: 'GET' }),
      resolve: async () => new Response('ok')
    })
    expect(apiResponse.status).toBe(404)

    const pageResponse = await handle({
      event: mockEvent({ pathname: '/%66amily-tree', method: 'GET' }),
      resolve: async () => new Response('ok')
    })
    expect(pageResponse.status).toBe(404)
  })

  it('blocks cross-origin and same-site mutations', async () => {
    resetDatabaseSwapLockForTests()
    const url = new URL('http://localhost:3000/logout')
    const event = {
      url,
      request: new Request(url, {
        method: 'POST',
        headers: { origin: 'http://localhost:4000', 'sec-fetch-site': 'same-site' }
      }),
      cookies: { get: () => undefined, delete: () => undefined, set: () => undefined },
      locals: {}
    } as unknown as Parameters<typeof handle>[0]['event']

    const response = await handle({ event, resolve: async () => new Response('ok') })
    expect(response.status).toBe(403)
  })

  it('does not return 503 during a read-only backup export', async () => {
    resetDatabaseSwapLockForTests()
    beginDatabaseBackup()
    try {
      const response = await handle({
        event: mockEvent({ pathname: '/wiki/home' }),
        resolve: async () => new Response('ok')
      })
      expect(response.status).toBe(200)
    } finally {
      endDatabaseBackup()
      resetDatabaseSwapLockForTests()
    }
  })

  it('hides disabled extension names from anonymous callers on private wikis', async () => {
    const previous = process.env.PUBLIC_READ
    process.env.PUBLIC_READ = 'false'
    try {
      resetDatabaseSwapLockForTests()
      openDatabase()
      setExtensionEnabled('family-tree', false)

      const response = await handle({
        event: mockEvent({ pathname: '/api/family-tree', method: 'GET' }),
        resolve: async () => new Response('ok')
      })
      expect(response.status).toBe(401)
    } finally {
      if (previous === undefined) delete process.env.PUBLIC_READ
      else process.env.PUBLIC_READ = previous
    }
  })
})
