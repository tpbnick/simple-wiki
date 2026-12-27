import { defaultSchema } from 'rehype-sanitize'
import type { Schema } from 'hast-util-sanitize'

type SchemaAttributeList = NonNullable<NonNullable<Schema['attributes']>[string]>

type SanitizeContribution = {
  classTokens?: string[]
  divStylePatterns?: RegExp[]
  divAttrs?: string[]
  extraAttributes?: Record<string, SchemaAttributeList>
}

const extensionSanitize = import.meta.glob<SanitizeContribution>(
  '../../../extensions/*/lib/sanitize.ts',
  { eager: true }
)

const contributions = Object.values(extensionSanitize)
const extraClassTokens = contributions.flatMap((module) => module.classTokens ?? [])
const extraDivStyles = contributions.flatMap((module) => module.divStylePatterns ?? [])
const extraDivAttrs = contributions.flatMap((module) => module.divAttrs ?? [])

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function mergedExtraAttributes(): Record<string, SchemaAttributeList> {
  const merged: Record<string, SchemaAttributeList> = {}
  for (const module of contributions) {
    for (const [tag, attrs] of Object.entries(module.extraAttributes ?? {})) {
      merged[tag] = [...(merged[tag] ?? []), ...attrs]
    }
  }
  return merged
}

const extensionAttributes = mergedExtraAttributes()

const wikiClassPattern = new RegExp(
  `^(alert|alert-info|alert-warning|wiki-|infobox-|imagebox-|user-template|template-missing${extraClassTokens.map((token) => `|${escapeRegExp(token)}`).join('')})`
)

const infoboxImageSizeStylePattern = /^width: \d{1,3}%; max-width: \d{1,3}%;?$/
const imageboxGridStylePattern =
  /^(--imagebox-cols: [1-4]; )?grid-template-columns: repeat\([1-4], minmax\(0, 1fr\)\);?$/
const shikiStylePattern =
  /^(--shiki-(?:light|dark)(?:-(?:bg|font-style|font-weight|text-decoration))?:\s*[#A-Za-z0-9 .,-]+(?:;\s*|$))+$/
const safeHeadingIdPattern = /^(?!main-content$|wiki-search$|app$|sidebar$)[\p{L}\p{N}\p{M}_.:-]+$/u

// Remove global id/name from '*' so arbitrary elements cannot clobber app DOM IDs,
// while still allowing clean IDs on headings and GFM footnote elements.
const globalAttributesWithoutIdName = (defaultSchema.attributes?.['*'] ?? []).filter(
  (entry) => entry !== 'id' && entry !== 'name'
)

const headingAttributes: SchemaAttributeList = [['id', safeHeadingIdPattern]]

/** Sanitize schema extended for wiki templates, infoboxes, Shiki output, and footnotes. */
export const wikiSanitizeSchema: Schema = {
  ...defaultSchema,
  // Clean heading fragment ids (#getting-started) in URLs and sidebar.
  clobberPrefix: '',
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    'aside',
    'section',
    'figure',
    'figcaption',
    'svg',
    'line',
    'path',
    'circle'
  ],
  attributes: {
    ...defaultSchema.attributes,
    '*': globalAttributesWithoutIdName,
    h1: [...(defaultSchema.attributes?.h1 ?? []), ...headingAttributes],
    h2: [...(defaultSchema.attributes?.h2 ?? []), ...headingAttributes],
    h3: [...(defaultSchema.attributes?.h3 ?? []), ...headingAttributes],
    h4: [...(defaultSchema.attributes?.h4 ?? []), ...headingAttributes],
    h5: [...(defaultSchema.attributes?.h5 ?? []), ...headingAttributes],
    h6: [...(defaultSchema.attributes?.h6 ?? []), ...headingAttributes],
    li: [...(defaultSchema.attributes?.li ?? []), ['id', /^user-content-fn-/]],
    a: [
      ...(defaultSchema.attributes?.a ?? []).filter(
        (entry) => !(Array.isArray(entry) && entry[0] === 'className')
      ),
      'rel',
      ['id', /^user-content-fnref-/],
      // className values must share one tuple or only the last tuple is used.
      ['className', 'data-footnote-backref', 'redlink', 'wiki-family-tree-embed__edit']
    ],
    aside: [['className', 'wiki-infobox', 'not-prose']],
    figure: [
      ['className', 'wiki-imagebox', 'not-prose', 'imagebox-long-captions', /^imagebox-/],
      'dataId'
    ],
    figcaption: [['className', /^imagebox-/]],
    span: [
      ...(defaultSchema.attributes?.span ?? []),
      ['className', 'line', /^imagebox-/],
      ['style', shikiStylePattern]
    ],
    section: [...(defaultSchema.attributes?.section ?? []), ['className', 'footnotes']],
    div: [
      ...(defaultSchema.attributes?.div ?? []),
      ['className', wikiClassPattern],
      ['style', imageboxGridStylePattern, /^--imagebox-cols: [1-4];?$/, ...extraDivStyles],
      'dataWikiPages',
      ...extraDivAttrs
    ],
    table: [...(defaultSchema.attributes?.table ?? []), ['className', 'infobox-data']],
    th: ['scope', 'colSpan', ['className', /^infobox-/], ...(defaultSchema.attributes?.th ?? [])],
    td: ['colSpan', ['className', /^infobox-/], ...(defaultSchema.attributes?.td ?? [])],
    img: [
      ...(defaultSchema.attributes?.img ?? []),
      'alt',
      'loading',
      'dataSize',
      ['style', infoboxImageSizeStylePattern]
    ],
    code: [['className', /.*/]],
    pre: [['className', /.*/], ['style', shikiStylePattern], 'tabIndex'],
    svg: [
      'xmlns',
      'width',
      'height',
      'viewBox',
      'fill',
      'stroke',
      'strokeWidth',
      'ariaHidden',
      ['className', /.*/]
    ],
    line: ['x1', 'y1', 'x2', 'y2', ...(extensionAttributes.line ?? [])],
    path: ['d'],
    circle: ['cx', 'cy', 'r']
  },
  protocols: defaultSchema.protocols
}
