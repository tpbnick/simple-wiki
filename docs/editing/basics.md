# Editing basics

<div class="screenshot">

![Split markdown editor](../assets/screenshots/editor.png)

_<strong>1.</strong> Namespace selector & preview toggle · <strong>2.</strong> Toolbar (formatting, infoboxes, image boxes, family trees, uploads) · <strong>3.</strong> Live client-side preview with syntax highlighting & infoboxes · <strong>4.</strong> Edit summary & Save bar._

</div>

## Creating a page

| Method              | Location                                                       |
| ------------------- | -------------------------------------------------------------- |
| **New page** button | Header (signed-in users)                                       |
| Red wiki link       | Click any `[[Page Title]]` link pointing to a nonexistent page |
| Search              | Select **Create "[query]"** when a search returns no matches   |
| Admin dashboard     | **Admin → Pages → New page**                                   |

::: tip Organizing pages into folders
Include `/` in a page title — for example, `Homelab / Docker` — to group related pages under collapsible folders on `/pages`.
:::

## Split editor

The editor provides a side-by-side workspace:

- **Left pane** — Markdown source editor
- **Right pane** — live client-side preview with syntax highlighting (updates as you type without server round-trips)

Use the **Hide preview / Preview** button in the top-right corner to toggle the preview pane. On desktop viewports, the preview opens by default and remembers your last state.

### Fields

| Field            | Description                                |
| ---------------- | ------------------------------------------ |
| **Title**        | Heading displayed at the top of the page   |
| **Namespace**    | `Article` (default), `Template`, or `Help` |
| **Edit summary** | Optional note recorded in revision history |
| **Content**      | Markdown body                              |

New page URLs are generated automatically from the title (for example, `/wiki/my-page`).

### Toolbar

Insert formatting, wiki links, citations, callouts, infoboxes, image boxes, file uploads, and family trees (when enabled) directly at the cursor.

### Keyboard shortcuts

| Shortcut                              | Action                                      |
| ------------------------------------- | ------------------------------------------- |
| <kbd>⌘S</kbd> / <kbd>Ctrl+S</kbd>     | Save changes                                |
| <kbd>⌘B</kbd> / <kbd>Ctrl+B</kbd>     | Bold selection                              |
| <kbd>⌘I</kbd> / <kbd>Ctrl+I</kbd>     | Italic selection                            |
| <kbd>Tab</kbd> / <kbd>Shift+Tab</kbd> | Indent / outdent lines in the Markdown pane |

### Saving and canceling

- **Save changes** publishes the update and records a new revision in history.
- **Cancel** returns to the article without saving.

If unsaved changes exist, the browser prompts for confirmation before leaving or closing the tab.

### Edit conflicts

If another edit is saved while your draft is open, a conflict banner presents two options:

- **Reload latest** — discard local edits and load the latest saved version.
- **Overwrite with mine** — replace the server version with your current draft.

## Editing an existing page

Open any article and click **Edit** (or press <kbd>E</kbd> while signed in) to load its current title and Markdown content.

## Namespaces

| Namespace  | Purpose                                                 |
| ---------- | ------------------------------------------------------- |
| `Article`  | Standard wiki content — indexed in search and `/pages`  |
| `Template` | Reusable `{{TemplateName}}` blocks                      |
| `Help`     | Documentation pages (such as the built-in `/wiki/help`) |

## Related guides

- [Markdown & wiki links](markdown.md)
- [Templates](templates.md)
- [Uploads](uploads.md)
- [References](references.md)
