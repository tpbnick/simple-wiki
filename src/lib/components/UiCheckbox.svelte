<script lang="ts">
import { Checkbox } from 'bits-ui'
import { Check } from 'lucide-svelte'

let {
  checked = $bindable(false),
  name,
  value = 'on',
  variant = 'primary',
  id,
  disabled = false
}: {
  checked?: boolean
  name?: string
  value?: string
  variant?: 'primary' | 'warning'
  id?: string
  disabled?: boolean
} = $props()

const checkedClasses = $derived(
  variant === 'warning'
    ? 'data-[state=checked]:border-warning data-[state=checked]:bg-warning data-[state=checked]:text-warning-content'
    : 'data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-content'
)
</script>

<Checkbox.Root
  {id}
  {name}
  {value}
  {disabled}
  bind:checked
  class="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-base-content/30
         bg-base-100 transition-colors hover:border-base-content/50
         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35
         disabled:opacity-50 {checkedClasses}"
>
  {#snippet children({ checked: isChecked })}
    {#if isChecked}
      <Check size={12} strokeWidth={3} />
    {/if}
  {/snippet}
</Checkbox.Root>
