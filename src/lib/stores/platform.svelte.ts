let isMac = $state(false)
let isTouch = $state(false)
let initialized = $state(false)

function detectMac(): boolean {
  if (typeof navigator === 'undefined') return false
  const uaDataPlatform = (navigator as Navigator & { userAgentData?: { platform?: string } })
    .userAgentData?.platform
  const platform = uaDataPlatform || navigator.platform || navigator.userAgent || ''
  return /mac/i.test(platform) && !/iphone|ipad|ipod/i.test(navigator.userAgent || '')
}

function detectTouch(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(pointer: coarse)').matches
}

/** Reactive OS/pointer detection for adapting keyboard shortcut hints. */
export const platformStore = {
  get isMac() {
    return isMac
  },
  get isTouch() {
    return isTouch
  },
  get initialized() {
    return initialized
  },
  init() {
    if (initialized) return
    isMac = detectMac()
    isTouch = detectTouch()
    initialized = true
  },
  shortcut(key: string): string {
    return isMac ? `⌘${key}` : `Ctrl+${key}`
  }
}
