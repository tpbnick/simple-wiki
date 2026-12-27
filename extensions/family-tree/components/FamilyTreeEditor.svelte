<script lang="ts">
import { Select } from 'bits-ui'
import {
  addChild,
  addParent,
  addSpouse,
  getPerson,
  linkParent,
  listLinkableParents,
  removePerson,
  updatePerson
} from '../lib/model.js'
import { personDisplayName } from '../lib/name.js'
import type { FamilyTreeData, FamilyTreePerson } from '../lib/types.js'
import { Upload, UserPlus, Baby, Trash2, ArrowUpFromLine, ChevronDown } from 'lucide-svelte'

interface Props {
  data: FamilyTreeData
  personId: string
  onchange: (data: FamilyTreeData) => void
}

let { data, personId, onchange }: Props = $props()

let person = $derived(getPerson(data, personId))
let linkableParents = $derived(listLinkableParents(data, personId))
let linkableParentItems = $derived(
  linkableParents.map((candidate) => ({
    value: candidate.id,
    label: personDisplayName(candidate.name)
  }))
)
let uploading = $state(false)
let uploadError = $state('')
let fileInput = $state<HTMLInputElement | null>(null)

function patch(
  fields: Partial<Pick<FamilyTreePerson, 'name' | 'birthYear' | 'deathYear' | 'imageUrl'>>
) {
  onchange(updatePerson(data, personId, fields))
}

async function handleImageUpload(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  const targetPersonId = personId
  uploading = true
  uploadError = ''

  try {
    const formData = new FormData()
    formData.set('file', file)
    const response = await fetch('/api/upload', { method: 'POST', body: formData })
    if (!response.ok) throw new Error('Upload failed')
    const payload = await response.json()
    onchange(updatePerson(data, targetPersonId, { imageUrl: payload.url }))
  } catch {
    uploadError = 'Could not upload image'
  } finally {
    uploading = false
  }
}
</script>

{#if person}
  <aside class="ft-editor">
    <p class="ft-editor__label">Selected person</p>
    <h2 class="ft-editor__title">{personDisplayName(person.name)}</h2>

    <label class="ft-field">
      <span>Name</span>
      <input
        type="text"
        value={person.name}
        placeholder="[[First Last]]"
        oninput={(e) => patch({ name: e.currentTarget.value })}
      />
      <span class="text-[0.7rem] text-base-content/45">
        Use [[Page Name]] to link to a wiki page.
      </span>
    </label>

    <div class="ft-field-row">
      <label class="ft-field">
        <span>Birth year</span>
        <input
          type="text"
          inputmode="numeric"
          placeholder="e.g. 1842"
          value={person.birthYear ?? ''}
          oninput={(e) => patch({ birthYear: e.currentTarget.value })}
        />
      </label>
      <label class="ft-field">
        <span>Death year</span>
        <input
          type="text"
          inputmode="numeric"
          placeholder="e.g. 1910"
          value={person.deathYear ?? ''}
          oninput={(e) => patch({ deathYear: e.currentTarget.value })}
        />
      </label>
    </div>

    <div class="ft-field">
      <span>Photo</span>
      <input
        bind:this={fileInput}
        type="file"
        accept="image/*"
        class="hidden"
        onchange={handleImageUpload}
      />
      <button
        type="button"
        class="h-8 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-base-300
               bg-base-100 text-xs font-medium text-base-content/85 shadow-2xs
               hover:bg-base-200 hover:border-base-content/20 active:scale-[0.98] transition-all
               disabled:opacity-50 w-full"
        disabled={uploading}
        onclick={() => fileInput?.click()}
      >
        <Upload size={14} />
        {uploading ? 'Uploading…' : person.imageUrl ? 'Change photo' : 'Add photo'}
      </button>
      {#if uploadError}
        <p class="text-xs text-error mt-1">{uploadError}</p>
      {/if}
    </div>

    {#if person.parentIds.length < 2}
      {#if person.parentIds.length === 0}
        <p class="ft-editor__notice">
          No parent is linked. Reconnect to someone already in the tree, or add a new parent.
        </p>
      {/if}
      {#if linkableParents.length > 0}
        <div class="ft-field">
          <span id="ft-link-parent-label">
            {person.parentIds.length === 0 ? 'Reconnect to parent' : 'Link existing parent'}
          </span>
          <Select.Root
            type="single"
            value=""
            items={linkableParentItems}
            onValueChange={(parentId) => {
              if (!parentId) return
              onchange(linkParent(data, personId, parentId))
            }}
          >
            <Select.Trigger
              aria-labelledby="ft-link-parent-label"
              class="flex h-8 w-full items-center justify-between gap-2 rounded-lg border border-base-300
                     bg-base-100 px-2.5 text-xs text-base-content/75 transition-colors
                     hover:border-base-content/25 focus:border-primary focus:outline-none focus:ring-2
                     focus:ring-primary/20"
            >
              <span class="truncate text-base-content/50">Choose someone…</span>
              <ChevronDown size={13} class="shrink-0 opacity-60" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Content
                sideOffset={4}
                collisionPadding={12}
                class="z-[110] w-[var(--bits-select-anchor-width)] max-h-56 overflow-y-auto rounded-xl
                       border border-base-300 bg-base-100 p-1 shadow-xl focus:outline-none"
              >
                <Select.Viewport class="space-y-0.5">
                  {#each linkableParentItems as candidate (candidate.value)}
                    <Select.Item
                      value={candidate.value}
                      label={candidate.label}
                      class="flex cursor-pointer select-none items-center rounded-lg px-2.5 py-1.5 text-xs
                             text-base-content/85 outline-none
                             data-[highlighted]:bg-base-200 data-[highlighted]:text-base-content"
                    >
                      <span class="truncate">{candidate.label}</span>
                    </Select.Item>
                  {/each}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        </div>
      {/if}
    {/if}

    <div class="ft-editor__actions">
      {#if person.parentIds.length < 2}
        <button
          type="button"
          class="h-8 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-base-300
                 bg-base-100 text-xs font-medium text-base-content/85 shadow-2xs
                 hover:bg-base-200 hover:border-base-content/20 active:scale-[0.98] transition-all"
          onclick={() => onchange(addParent(data, personId))}
        >
          <ArrowUpFromLine size={14} />
          Add parent
        </button>
      {/if}
      {#if !person.spouseId}
        <button
          type="button"
          class="h-8 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-base-300
                 bg-base-100 text-xs font-medium text-base-content/85 shadow-2xs
                 hover:bg-base-200 hover:border-base-content/20 active:scale-[0.98] transition-all"
          onclick={() => onchange(addSpouse(data, personId))}
        >
          <UserPlus size={14} />
          Add spouse
        </button>
      {/if}
      <button
        type="button"
        class="h-8 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-base-300
               bg-base-100 text-xs font-medium text-base-content/85 shadow-2xs
               hover:bg-base-200 hover:border-base-content/20 active:scale-[0.98] transition-all"
        onclick={() => onchange(addChild(data, personId))}
      >
        <Baby size={14} />
        Add child
      </button>
      {#if personId !== data.rootId}
        <button
          type="button"
          class="h-8 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-error/35
                 bg-base-100 text-xs font-medium text-error shadow-2xs
                 hover:bg-error/10 hover:border-error/60 active:scale-[0.98] transition-all"
          onclick={() => onchange(removePerson(data, personId))}
        >
          <Trash2 size={14} />
          Remove
        </button>
      {/if}
    </div>
  </aside>
{/if}
