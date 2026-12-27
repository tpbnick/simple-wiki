import {
  infoboxDataFromParams,
  renderInfoboxHtml,
  type InfoboxEntry,
  type InfoboxTextEntry
} from './infobox-editor.js'

interface InfoboxConfig {
  fieldOrder?: string[]
  labelMap?: Record<string, string>
}

const VARIANT_CONFIGS: Record<string, InfoboxConfig> = {
  Country: {
    fieldOrder: ['capital', 'area', 'population', 'currency', 'language', 'government'],
    labelMap: {
      capital: 'Capital',
      area: 'Area',
      population: 'Population',
      currency: 'Currency',
      language: 'Language(s)',
      government: 'Government'
    }
  },
  Person: {
    fieldOrder: ['born', 'died', 'nationality', 'occupation', 'known_for'],
    labelMap: {
      born: 'Born',
      died: 'Died',
      nationality: 'Nationality',
      occupation: 'Occupation',
      known_for: 'Known for'
    }
  }
}

/**
 * Renders the built-in infobox template as HTML.
 * @param params - Template parameters from the wiki source.
 * @param variant - Optional named variant, such as `Country` or `Person`.
 */
export function renderInfobox(params: Record<string, string>, variant?: string): string {
  const templateName = variant ? `Infobox ${variant}` : 'Infobox'
  const data = infoboxDataFromParams(params, templateName)

  if (variant && VARIANT_CONFIGS[variant]) {
    data.entries = sortVariantEntries(data.entries, VARIANT_CONFIGS[variant])
  }

  return renderInfoboxHtml(data)
}

function sortVariantEntries(entries: InfoboxEntry[], config: InfoboxConfig): InfoboxEntry[] {
  const { fieldOrder = [], labelMap = {} } = config
  const images = entries.filter((entry) => entry.type === 'image')
  const textEntries = entries.filter((entry): entry is InfoboxTextEntry => entry.type === 'text')

  const buckets = new Map<string, InfoboxTextEntry[]>()
  for (const entry of textEntries) {
    const key = entry.label.toLowerCase()
    const list = buckets.get(key)
    if (list) list.push(entry)
    else buckets.set(key, [entry])
  }

  const orderedText: InfoboxTextEntry[] = []
  const consumedKeys = new Set<string>()

  for (const field of fieldOrder) {
    const key = field.toLowerCase()
    const list = buckets.get(key)
    if (!list) continue
    consumedKeys.add(key)
    for (const entry of list) {
      orderedText.push({
        ...entry,
        label: labelMap[key] ?? entry.label
      })
    }
  }

  for (const entry of textEntries) {
    const key = entry.label.toLowerCase()
    if (consumedKeys.has(key)) continue
    orderedText.push({
      ...entry,
      label: labelMap[key] ?? entry.label
    })
  }

  return [...images, ...orderedText]
}
