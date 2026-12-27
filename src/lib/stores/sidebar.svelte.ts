class SidebarStore {
  desktopOpen = $state(true)
  mobileOpen = $state(false)
  isMobile = $state(false)
  enabled = $state(true)
  private initialized = false

  get isOpen() {
    if (!this.enabled) return false
    return this.isMobile ? this.mobileOpen : this.desktopOpen
  }

  get isDesktopOpen() {
    return this.enabled ? this.desktopOpen : false
  }

  get isMobileOpen() {
    return this.enabled && this.isMobile ? this.mobileOpen : false
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    if (!enabled) this.mobileOpen = false
  }

  toggle() {
    if (!this.enabled) return
    if (this.isMobile) {
      this.mobileOpen = !this.mobileOpen
      return
    }
    this.desktopOpen = !this.desktopOpen
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('wiki-sidebar', this.desktopOpen ? '1' : '0')
    }
  }

  closeMobile() {
    this.mobileOpen = false
  }

  close() {
    if (this.isMobile) {
      this.mobileOpen = false
      return
    }
    this.desktopOpen = false
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('wiki-sidebar', '0')
    }
  }

  init() {
    if (typeof window === 'undefined') return
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('wiki-sidebar')
      if (saved !== null) this.desktopOpen = saved === '1'
    }
    const mq = window.matchMedia('(max-width: 1023px)')
    this.isMobile = mq.matches
    if (mq.matches) this.mobileOpen = false
    if (!this.initialized) {
      this.initialized = true
      mq.addEventListener('change', (event) => {
        this.isMobile = event.matches
        if (!event.matches) this.mobileOpen = false
      })
    }
  }
}

export const sidebarStore = new SidebarStore()
