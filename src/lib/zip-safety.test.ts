import { describe, expect, it } from 'vitest'
import {
  safeUnzip,
  validateZipArchiveLimits,
  validateUnzippedEntrySizes,
  ZipSafetyError
} from '$lib/zip-safety.js'
import { zipSync } from 'fflate'

describe('validateZipArchiveLimits', () => {
  it('accepts a small valid zip archive', () => {
    const zip = zipSync({
      'manifest.txt': new TextEncoder().encode('wiki_name=Wiki'),
      'wiki.db': new Uint8Array([1, 2, 3])
    })

    expect(() =>
      validateZipArchiveLimits(zip, {
        maxEntries: 10,
        maxTotalUncompressed: 1024,
        maxEntryUncompressed: 1024
      })
    ).not.toThrow()
  })

  it('rejects archives with too many entries', () => {
    const zip = zipSync({ 'a.txt': new Uint8Array([1]) })
    expect(() =>
      validateZipArchiveLimits(zip, {
        maxEntries: 0,
        maxTotalUncompressed: 1024,
        maxEntryUncompressed: 1024
      })
    ).toThrow(ZipSafetyError)
  })
})

describe('validateUnzippedEntrySizes', () => {
  it('rejects decompressed entries that exceed limits', () => {
    expect(() =>
      validateUnzippedEntrySizes(
        { 'wiki.db': new Uint8Array(2048) },
        {
          maxEntries: 10,
          maxTotalUncompressed: 1024,
          maxEntryUncompressed: 1024
        }
      )
    ).toThrow(ZipSafetyError)
  })

  it('blocks spoofed Central Directory sizes during streaming safeUnzip', () => {
    const payload = new Uint8Array(8192).fill(65)
    const zip = new Uint8Array(zipSync({ 'bomb.txt': payload }))

    // Overwrite uncompressedSize (offset + 24) in Central Directory header to spoof 1 byte.
    for (let i = 0; i < zip.length - 46; i++) {
      if (zip[i] === 0x50 && zip[i + 1] === 0x4b && zip[i + 2] === 0x01 && zip[i + 3] === 0x02) {
        zip[i + 24] = 1
        zip[i + 25] = 0
        zip[i + 26] = 0
        zip[i + 27] = 0
        break
      }
    }

    expect(() =>
      safeUnzip(zip, {
        maxEntries: 10,
        maxTotalUncompressed: 1024,
        maxEntryUncompressed: 1024
      })
    ).toThrow(ZipSafetyError)
  })
})
