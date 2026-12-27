<script lang="ts">
import { Dialog } from 'bits-ui'
import { asset } from '$app/paths'
import { getBuildInfo } from '$lib/build-info.js'
import { formatBuildDate } from '$lib/format.js'

let {
  open,
  onClose,
  dialogEl = $bindable<HTMLDivElement | null>(null)
}: {
  open: boolean
  onClose: () => void
  dialogEl?: HTMLDivElement | null
} = $props()

const buildInfo = getBuildInfo()
const hasCommit = buildInfo.commitSha !== 'unknown'
</script>

<Dialog.Root
  {open}
  onOpenChange={(next) => {
    if (!next) onClose()
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm" />
    <Dialog.Content
      bind:ref={dialogEl}
      class="fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2
             rounded-2xl border border-base-300 bg-base-100 p-6 text-center shadow-xl focus:outline-none"
    >
      <img src={asset('logo.png')} alt="" width="64" height="64" class="mx-auto mb-3 rounded-xl" />
      <Dialog.Title class="text-lg font-bold text-base-content">Simple-Wiki</Dialog.Title>
      <Dialog.Description class="text-sm text-base-content/60 mt-1 mb-5">
        A simple markdown wiki application
      </Dialog.Description>

      <dl class="text-sm text-base-content/70 space-y-2 mb-6 text-left">
        <div class="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
          <dt class="text-base-content/50">Version</dt>
          <dd class="font-mono font-medium text-base-content">v{buildInfo.version}</dd>
        </div>
        <div class="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
          <dt class="text-base-content/50">Last update</dt>
          <dd class="font-medium text-base-content">{formatBuildDate(buildInfo.commitDate)}</dd>
        </div>
        <div class="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
          <dt class="text-base-content/50">Last commit</dt>
          <dd>
            {#if hasCommit}
              <a
                href={buildInfo.commitUrl}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 font-mono text-sm text-primary hover:underline"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path
                    d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"
                  />
                  <path d="M9 18c-4.51 2-5-2-7-2" />
                </svg>
                {buildInfo.shortCommit}
              </a>
            {:else}
              <span class="font-mono text-sm text-base-content/50">unknown</span>
            {/if}
          </dd>
        </div>
      </dl>

      <p class="text-sm text-base-content/60">
        Made with <span aria-label="love">♥</span> by
        <a
          href="https://nickplatt.dev"
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary hover:underline font-medium"
        >
          Nick Platt
        </a>
      </p>

      <Dialog.Close
        type="button"
        class="mt-6 h-9 px-4 rounded-lg text-sm font-medium text-base-content/70
               hover:bg-base-200 border border-base-300 transition-all"
      >
        Close
      </Dialog.Close>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
