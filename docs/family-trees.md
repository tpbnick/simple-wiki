# Family trees

<div class="screenshot">

![Family tree editor](assets/screenshots/family-tree.png)

_<strong>1.</strong> Pan/zoom canvas & Recenter button · <strong>2.</strong> Resizable Selected person inspector · <strong>3.</strong> Relationship actions (parent, spouse, child, remove)._

</div>

The bundled Family Tree extension provides interactive genealogy diagrams that can be viewed standalone or embedded inside wiki articles.

Visitors can view trees when public read access is enabled. Creating, editing, and deleting trees requires an authenticated account.

## Accessing family trees

Open `/family-tree`, select **Family trees** under **Explore** in the sidebar, or click **Open** in **Admin → Extensions**.

| Action                    | Access level        |
| ------------------------- | ------------------- |
| Browse and view trees     | Everyone            |
| **New tree** / **Delete** | Authenticated users |

## Tree editor

At `/family-tree/[slug]`, the workspace displays a centered interactive canvas alongside a full-height person inspector panel.

### Person inspector

Select any person node to edit their details:

- **Name** — supports `[[wiki links]]` to link directly to biography pages
- **Birth year** / **Death year**
- **Photo** — upload an image stored in `/uploads/`

Drag the vertical divider between the canvas and inspector to resize the panel. Your width preference is saved per browser.

### Canvas controls & relationships

- **Add child**, **Add spouse**, **Add parent**
- **Link existing parent** — connect to an existing node in the tree
- **Remove** — delete the selected person
- **Pan** — click and drag on the canvas
- **Zoom** — scroll wheel
- **Recenter** — top-right crosshair button
- Select a person to highlight their paternal lineage

Click **Save** (or press <kbd>⌘S</kbd> / <kbd>Ctrl+S</kbd>) to persist changes. Unsaved edits trigger a leave-confirmation warning, and concurrent edits display the standard **Reload latest** / **Overwrite with mine** conflict banner.

On narrow mobile viewports, the person inspector stacks below the canvas.

## Embedding in articles

```markdown
{{FamilyTree|family=smith-family}}
```

The `family` parameter matches the tree slug (`/family-tree/smith-family`).

In the page editor, use the **Family tree** toolbar popover to insert an existing tree or create a new one inline. Embedded trees support interactive pan/zoom for readers and display an **Edit tree** link for authenticated editors.

## Disabling the extension

Toggle **Family Tree** off in **Admin → Extensions**. When disabled, tree routes return `404`, embedded blocks display a disabled notice, and editor/sidebar links are hidden.
