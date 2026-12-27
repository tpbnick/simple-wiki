<script lang="ts">
import { Popover, Select, Slider, ToggleGroup } from 'bits-ui'
import { Settings, HelpCircle, Info, ChevronDown, Check, Sun, Moon } from 'lucide-svelte'
import { settingsStore } from '$lib/stores/settings.svelte.js'
import { theme } from '$lib/stores/theme.svelte.js'
import { FONTS, SIZES } from '$lib/reading-options.js'
import { READING_WIDTH_OPTIONS, readingWidthIndex } from '$lib/reading-width.js'
import { aboutDialogStore } from '$lib/stores/about-dialog.svelte.js'
import type { WikiTheme } from '$lib/wiki-theme.js'
import UiTooltip from './UiTooltip.svelte'

let { initialTheme }: { initialTheme?: WikiTheme } = $props()

let open = $state(false)

const currentTheme = $derived<WikiTheme>(
  theme.initialized ? theme.current : (initialTheme ?? 'wiki-light')
)
const fontId = $derived(settingsStore.fontId)
const sizeId = $derived(settingsStore.sizeId)
const readingWidth = $derived(settingsStore.readingWidth)
const widthIndex = $derived(readingWidthIndex(readingWidth))
const selectedFont = $derived(FONTS.find((font) => font.id === fontId) ?? FONTS[0])
const fontSelectItems = FONTS.map((font) => ({ value: font.id, label: font.label }))
</script>

<Popover.Root bind:open>
  <UiTooltip label="Settings" disabled={open}>
    {#snippet children({ props: tooltipProps })}
      <Popover.Trigger
        {...tooltipProps}
        aria-label="Reading settings"
        class="w-8 h-8 flex items-center justify-center rounded-lg text-base-content/50
               hover:bg-base-200 hover:text-base-content transition-colors"
      >
        <Settings size={15} />
      </Popover.Trigger>
    {/snippet}
  </UiTooltip>

  <Popover.Portal>
    <Popover.Content
      id="reading-settings-panel"
      align="end"
      sideOffset={8}
      collisionPadding={12}
      aria-label="Reading settings"
      class="z-[90] w-64 bg-base-100 border border-base-300 rounded-xl shadow-xl p-4 space-y-4
             focus:outline-none"
    >
      <div>
        <span
          id="reading-theme-label"
          class="block text-[0.65rem] font-bold uppercase tracking-widest text-base-content/40 mb-2"
        >
          Appearance
        </span>
        <ToggleGroup.Root
          type="single"
          value={currentTheme}
          aria-labelledby="reading-theme-label"
          onValueChange={(next) => {
            if (next === 'wiki-light' || next === 'wiki-dark') {
              theme.set(next)
            }
          }}
          class="grid grid-cols-2 gap-1 rounded-lg bg-base-200 p-1"
        >
          <ToggleGroup.Item
            value="wiki-light"
            class="inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium
                   text-base-content/60 transition-colors hover:text-base-content
                   data-[state=on]:bg-base-100 data-[state=on]:text-base-content data-[state=on]:shadow-sm
                   focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <Sun size={13} />
            Light
          </ToggleGroup.Item>
          <ToggleGroup.Item
            value="wiki-dark"
            class="inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium
                   text-base-content/60 transition-colors hover:text-base-content
                   data-[state=on]:bg-base-100 data-[state=on]:text-base-content data-[state=on]:shadow-sm
                   focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <Moon size={13} />
            Dark
          </ToggleGroup.Item>
        </ToggleGroup.Root>
      </div>

      <div>
        <span
          id="reading-font-label"
          class="block text-[0.65rem] font-bold uppercase tracking-widest text-base-content/40 mb-2"
        >
          Font
        </span>
        <Select.Root
          type="single"
          value={fontId}
          items={fontSelectItems}
          onValueChange={(next) => {
            if (next) settingsStore.setFont(next)
          }}
        >
          <Select.Trigger
            aria-labelledby="reading-font-label"
            class="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-base-300
                   bg-base-200/60 px-3 text-sm text-base-content transition-colors
                   hover:border-base-content/25 focus:border-primary focus:outline-none focus:ring-2
                   focus:ring-primary/20"
            style="font-family: {selectedFont.stack}"
          >
            <span class="truncate">{selectedFont.label}</span>
            <ChevronDown size={14} class="shrink-0 text-base-content/50" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              sideOffset={6}
              collisionPadding={12}
              class="z-[110] w-[var(--bits-select-anchor-width)] rounded-xl border border-base-300
                     bg-base-100 p-1 shadow-xl focus:outline-none"
            >
              <Select.Viewport class="space-y-0.5">
                {#each FONTS as font (font.id)}
                  <Select.Item
                    value={font.id}
                    label={font.label}
                    class="flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg
                           px-2.5 py-2 text-sm text-base-content/80 outline-none
                           data-[highlighted]:bg-base-200 data-[highlighted]:text-base-content
                           data-[selected]:bg-primary/10 data-[selected]:text-primary data-[selected]:font-medium"
                    style="font-family: {font.stack}"
                  >
                    {#snippet children({ selected })}
                      <span class="truncate">{font.label}</span>
                      {#if selected}
                        <Check size={14} class="shrink-0 text-primary" />
                      {/if}
                    {/snippet}
                  </Select.Item>
                {/each}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>

      <div>
        <span
          id="reading-size-label"
          class="block text-[0.65rem] font-bold uppercase tracking-widest text-base-content/40 mb-2"
        >
          Text size
        </span>
        <ToggleGroup.Root
          type="single"
          value={sizeId}
          aria-labelledby="reading-size-label"
          onValueChange={(next) => {
            if (next) settingsStore.setSize(next)
          }}
          class="flex gap-1"
        >
          {#each SIZES as size (size.id)}
            <ToggleGroup.Item
              value={size.id}
              class="flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors
                     text-base-content/60 hover:bg-base-200 hover:text-base-content
                     data-[state=on]:bg-primary/10 data-[state=on]:text-primary
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              {size.label}
            </ToggleGroup.Item>
          {/each}
        </ToggleGroup.Root>
      </div>

      <div class="hidden md:block">
        <div class="flex items-center justify-between mb-1.5">
          <span
            id="reading-width-label"
            class="text-[0.65rem] font-bold uppercase tracking-widest text-base-content/40"
          >
            Width
          </span>
          <span class="text-xs font-mono text-base-content/60">{readingWidth}%</span>
        </div>
        <Slider.Root
          type="single"
          min={0}
          max={READING_WIDTH_OPTIONS.length - 1}
          step={1}
          value={widthIndex}
          onValueChange={(next) => settingsStore.setReadingWidthIndex(next)}
          class="relative flex w-full touch-none select-none items-center py-2"
        >
          {#snippet children({ thumbItems })}
            <span class="relative h-1.5 w-full grow overflow-hidden rounded-full bg-base-300">
              <Slider.Range class="absolute h-full bg-primary" />
            </span>
            {#each thumbItems as thumb (thumb.index)}
              <Slider.Thumb
                index={thumb.index}
                aria-labelledby="reading-width-label"
                aria-valuetext={`${readingWidth}%`}
                class="block h-4 w-4 rounded-full border-2 border-primary bg-base-100 shadow-sm
                       transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            {/each}
          {/snippet}
        </Slider.Root>
      </div>

      <div class="border-t border-base-300 pt-3 space-y-1">
        <a
          href="/wiki/help"
          onclick={() => (open = false)}
          class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-base-content/60
                 hover:bg-base-200 hover:text-base-content transition-colors"
        >
          <HelpCircle size={14} />
          Help
        </a>
        <button
          type="button"
          onclick={() => {
            open = false
            aboutDialogStore.show()
          }}
          class="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-base-content/60
                 hover:bg-base-200 hover:text-base-content transition-colors text-left"
        >
          <Info size={14} />
          About
        </button>
      </div>
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>
