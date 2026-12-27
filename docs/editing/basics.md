# Editing basics

<div class="screenshot" markdown>

![Split markdown editor](../assets/screenshots/editor.png)
_<strong>1.</strong> Namespace selector & preview toggle · <strong>2.</strong> Toolbar (formatting, infoboxes, image boxes, family trees, uploads) · <strong>3.</strong> Live client-side preview with syntax highlighting & infoboxes · <strong>4.</strong> Edit summary & Save bar._

</div>

## Ways to create a page

| How                 | Where                                                          |
| ------------------- | -------------------------------------------------------------- |
| **New page** button | Header (signed in)                                             |
| Red wiki link       | Click a `[[Page Title]]` link to a page that doesn't exist yet |
| Search              | **Create "[query]"** when search finds nothing (signed in)     |
| Admin               | **Admin → Pages → New page**                                   |

!!! tip "Organizing into folders"
Use `/` in a page title — such as `Homelab / Docker` — to group related pages under collapsible folders on `/pages`.

## The editor

You'll see a split view:

- **Left** — markdown source
- **Right** — live client-side preview with syntax highlighting (updates as you type, no server round-trip)

Toggle preview with the **Hide preview / Preview** button in the top-right. On desktop, preview starts open and your preference is remembered in the browser.

### Fields

| Field            | Purpose                                                        |
| ---------------- | -------------------------------------------------------------- |
| **Title**        | The name shown at the top of the page                          |
| **Namespace**    | `Article` (normal), `Template`, or `Help`                      |
| **Edit summary** | Short note about what you changed (optional, shows in history) |
| **Content**      | The markdown body                                              |

New pages get an address like `/wiki/my-page` based on the title you enter.

### Toolbar

Quick inserts for formatting, wiki links, references, callouts, infoboxes, image boxes, uploads, and family trees (when the extension is enabled).

### Keyboard shortcuts

| Shortcut                | Action                                      |
| ----------------------- | ------------------------------------------- |
| ++cmd+s++ / ++ctrl+s++  | Save changes                                |
| ++cmd+b++ / ++ctrl+b++  | Bold selection                              |
| ++cmd+i++ / ++ctrl+i++  | Italic selection                            |
| ++tab++ / ++shift+tab++ | Indent / outdent lines in the markdown pane |

### Saving and canceling

**Save changes** publishes your changes and adds a revision to history.

**Cancel** returns to the article without saving.

If you've typed anything, the editor warns you before navigating away or closing the tab.

### Edit conflicts

If someone else saved while you were editing, the editor shows a conflict banner with two choices:

- **Reload latest** — discard your draft and load their version
- **Overwrite with mine** — keep your draft and replace what’s on the server

## Editing an existing page

Open the article and click **Edit** (or press ++e++ while signed in). The editor loads the current title and content.

## Namespaces

| Namespace  | Use                                                     |
| ---------- | ------------------------------------------------------- |
| `Article`  | Normal wiki pages — searchable, listed on `/pages`      |
| `Template` | Reusable `{{TemplateName}}` blocks                      |
| `Help`     | Help content (the built-in `/wiki/help` page uses this) |

Most pages should be `Article`.

## Next steps

- [Markdown & wiki links](markdown.md)
- [Templates](templates.md)
- [Uploads](uploads.md)
- [References](references.md)
