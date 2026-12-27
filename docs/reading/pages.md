# Reading pages

<div class="screenshot">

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

Long articles display a live table of contents under **On this page** in the sidebar (headings H1–H4). The active section updates automatically as you scroll, and selecting any entry jumps directly to that heading.

## Wiki links

`[[Page Title]]` links to another article in the wiki. Existing pages render as standard blue links.

**Red links** indicate pages that do not exist yet. Authenticated users can select a red link to create the target page.

## Images

Click an image to open a lightbox. Use arrow keys or the on-screen controls to zoom and move between images.

## References

Pages with citations get a **References** section at the bottom. Click a citation number to jump to the source.

See [References](../editing/references.md) for how to write them.

## Browsing all pages

<div class="screenshot">

![All Pages hierarchical view](../assets/screenshots/pages.png)

_<strong>1.</strong> Articles & Templates tabs · <strong>2.</strong> Hierarchy / A–Z toggle · <strong>3.</strong> Collapsible folders built from `/` in page titles._

</div>

Go to **All pages** (`/pages`) to browse the wiki:

- **Hierarchy view** (default) automatically groups pages with `/` in their title (like `Homelab / Docker` and `Homelab / Backups`) into collapsible folders
- **A–Z view** shows a flat alphabetical index
- Use the filter box to narrow either view live, or switch to the **Templates** tab (`/pages?ns=template`)
