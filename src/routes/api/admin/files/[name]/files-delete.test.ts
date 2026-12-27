import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import { DELETE, PATCH } from './+server.js'
import { getPage, recordUpload, savePage } from '$lib/db/index.js'
import { installTempWikiEnv } from '$lib/test/db-env.js'
import { uploadsDirectory } from '$lib/uploads.server.js'

installTempWikiEnv('wiki-admin-files-')

const adminLocals: App.Locals = {
  user: { id: 1, username: 'admin', mustChangePw: false, isAdmin: true }
}

const editorLocals: App.Locals = {
  user: { id: 2, username: 'editor', mustChangePw: false, isAdmin: false }
}

function deleteEvent(filename: string, locals: App.Locals) {
  return {
    params: { name: filename },
    locals,
    getClientAddress: () => '127.0.0.1',
    request: new Request(`http://localhost/api/admin/files/${filename}`, { method: 'DELETE' })
  } as Parameters<typeof DELETE>[0]
}

describe('DELETE /api/admin/files/[name]', () => {
  it('rejects anonymous callers', () => {
    expect(() => DELETE(deleteEvent('x.png', {}))).toThrow(expect.objectContaining({ status: 401 }))
  })

  it('rejects non-admin callers', () => {
    expect(() => DELETE(deleteEvent('x.png', editorLocals))).toThrow(
      expect.objectContaining({ status: 403 })
    )
  })

  it('deletes an unreferenced file', async () => {
    writeFileSync(join(uploadsDirectory(), 'orphan.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    recordUpload('orphan.png', 'orphan.png', 4, 'image/png', 'hash-orphan')

    const response = await DELETE(deleteEvent('orphan.png', adminLocals))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ ok: true })
  })

  it('refuses to delete a referenced file', async () => {
    writeFileSync(join(uploadsDirectory(), 'keep.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    recordUpload('keep.png', 'keep.png', 4, 'image/png', 'hash-keep')
    savePage('uses-file', 'Uses File', 'See /uploads/keep.png', 'article', 'create')

    const response = await DELETE(deleteEvent('keep.png', adminLocals))
    expect(response.status).toBe(409)
  })

  it('does not treat underscores as LIKE wildcards when checking references', async () => {
    writeFileSync(join(uploadsDirectory(), 'a_b.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    recordUpload('a_b.png', 'a_b.png', 4, 'image/png', 'hash-ab')
    savePage('uses-axb', 'Uses AXB', 'See /uploads/axb.png', 'article', 'create')

    const response = await DELETE(deleteEvent('a_b.png', adminLocals))
    expect(response.status).toBe(200)
  })
})

describe('PATCH /api/admin/files/[name]', () => {
  function patchEvent(filename: string, body: unknown) {
    return {
      params: { name: filename },
      locals: adminLocals,
      getClientAddress: () => '127.0.0.1',
      request: new Request(`http://localhost/api/admin/files/${filename}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body)
      })
    } as Parameters<typeof PATCH>[0]
  }

  it('returns 409 without deleting target file when renaming onto an existing name', async () => {
    const aPath = join(uploadsDirectory(), 'a.png')
    const bPath = join(uploadsDirectory(), 'b.png')
    writeFileSync(aPath, Buffer.from('file-a-bytes'))
    writeFileSync(bPath, Buffer.from('file-b-bytes'))
    recordUpload('a.png', 'a.png', 12, 'image/png', 'hash-a')
    recordUpload('b.png', 'b.png', 12, 'image/png', 'hash-b')

    await expect(PATCH(patchEvent('a.png', { newName: 'b.png' }))).rejects.toMatchObject({
      status: 409
    })

    expect(existsSync(aPath)).toBe(true)
    expect(existsSync(bPath)).toBe(true)
    expect(readFileSync(bPath, 'utf8')).toBe('file-b-bytes')
  })

  it('rejects extension changes and null bodies cleanly', async () => {
    writeFileSync(join(uploadsDirectory(), 'photo.png'), Buffer.from('png-bytes'))
    recordUpload('photo.png', 'photo.png', 9, 'image/png', 'hash-photo')

    await expect(PATCH(patchEvent('photo.png', { newName: 'photo.pdf' }))).rejects.toMatchObject({
      status: 400
    })
    await expect(PATCH(patchEvent('photo.png', null))).rejects.toMatchObject({
      status: 400
    })
  })

  it('updates only referencing pages and preserves unrelated pages updated_at', async () => {
    writeFileSync(join(uploadsDirectory(), 'pic.png'), Buffer.from('pic-bytes'))
    recordUpload('pic.png', 'pic.png', 9, 'image/png', 'hash-pic')
    savePage(
      'uses-pic',
      'Uses Pic',
      'Image ![](/uploads/pic.png) and /uploads/pic.png.bak',
      'article'
    )
    const unrelated = savePage('unrelated', 'Unrelated', 'No images here', 'article')

    const res = await PATCH(patchEvent('pic.png', { newName: 'renamed.png' }))
    expect(res.status).toBe(200)
    expect(getPage('uses-pic')?.content).toBe(
      'Image ![](/uploads/renamed.png) and /uploads/pic.png.bak'
    )
    expect(getPage('unrelated')?.updated_at).toBe(unrelated.updated_at)
  })
})
