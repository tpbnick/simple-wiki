# Reading pages

<div class="screenshot" markdown>

![Reading an article](../assets/screenshots/navigation.png)
_<strong>1.</strong> Explore & live table of contents · <strong>2.</strong> Search & quick jump · <strong>3.</strong> Edit (signed in) & History (everyone) · <strong>4.</strong> Reading settings._

</div>

## Home page

The home page (`/`) opens whichever article is configured as the **Homepage** in **Admin → Pages** (defaults to `home`, the built-in welcome page with tips and a syntax cheat sheet).

## Articles

Wiki pages live at `/wiki/[slug]` — for example, `/wiki/my-page`.

Each article shows:

- The page title and last-edited timestamp
- **History** (visible to everyone) and **Edit** (signed-in users)
- Rendered markdown — Shiki syntax-highlighted code blocks with a one-click **Copy** button, tables, callouts, infoboxes, image boxes, and embedded family trees
- Hover over any heading (`h2`–`h4`) and click `#` to copy a direct link to that section

## Table of contents

Long articles get a live table of contents under **On this page** in the sidebar (headings level 1–4). The active section updates as you scroll, and clicking any heading jumps smoothly to it.

## Wiki links

`[[Page Title]]` links to another page. Existing pages show as normal blue links.

**Red links** mean the page doesn't exist yet. If you're signed in, clicking one lets you create it.

## Images

Click an image to open a lightbox. Use arrow keys or the on-screen controls to zoom and move between images.

## References

Pages with citations get a **References** section at the bottom. Click a citation number to jump to the source.

See [References](../editing/references.md) for how to write them.

## Browsing all pages

<div class="screenshot" markdown>

![All Pages hierarchical view](../assets/screenshots/pages.png)
_<strong>1.</strong> Articles & Templates tabs · <strong>2.</strong> Hierarchy / A–Z toggle · <strong>3.</strong> Collapsible folders built from `/` in page titles._

</div>

Go to **All pages** (`/pages`) to browse the wiki:

- **Hierarchy view** (default) automatically groups pages with `/` in their title (like `Homelab / Docker` and `Homelab / Backups`) into collapsible folders
- **A–Z view** shows a flat alphabetical index
- Use the filter box to narrow either view live, or switch to the **Templates** tab (`/pages?ns=template`)
