let open = $state(false)

/** Shared open state for the global quick-jump command palette (⌘K / Ctrl+K). */
export const commandPaletteStore = {
  get isOpen() {
    return open
  },
  open() {
    open = true
  },
  close() {
    open = false
  },
  toggle() {
    open = !open
  }
}
