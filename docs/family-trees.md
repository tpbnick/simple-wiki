# Family trees

<div class="screenshot" markdown>

![Family tree editor](assets/screenshots/family-tree.png)
_<strong>1.</strong> Pan/zoom canvas & Recenter button · <strong>2.</strong> Resizable Selected person inspector · <strong>3.</strong> Relationship actions (parent, spouse, child, remove)._

</div>

The Family Tree extension adds interactive genealogy trees you can embed in any article.

Anyone can **view** trees. Creating, editing, and deleting trees requires a signed-in account.

## Finding trees

Go to `/family-tree`, click **Family trees** in the sidebar under **Explore**, or open **Admin → Extensions → Open**.

| Action                    | Who             |
| ------------------------- | --------------- |
| Browse and open trees     | Everyone        |
| **New tree** / **Delete** | Signed-in users |

## Tree editor

At `/family-tree/[slug]` you'll see a centered interactive canvas on the left and a full-height person inspector on the right.

### Sidebar — person details

Select a person to edit:

- **Name** — supports `[[wiki links]]` to biography pages
- **Birth year** / **Death year**
- **Photo** — upload an image

Drag the divider between the canvas and sidebar to resize. Your preferred width is saved in the browser.

### Canvas — relationships

- **Add child**, **Add spouse**, **Add parent**
- **Link existing parent** — connect to someone already in the tree
- **Remove** — remove the selected person
- **Pan** — drag the canvas
- **Zoom** — scroll wheel
- **Recenter** — top-right crosshair button
- Click a person to highlight their paternal line

Click **Save** (or press ++cmd+s++ / ++ctrl+s++) when you're done. The editor warns you if you try to leave with unsaved changes. If someone else saved first, use **Reload latest** or **Overwrite with mine**.

On phones, the person sidebar stacks under the canvas.

## Embedding in articles

```markdown
{{FamilyTree|family=smith-family}}
```

The slug matches the tree URL (`/family-tree/smith-family`).

From the page editor, use the **Family tree** toolbar popover to insert an existing tree or create a new one inline.

In the rendered article:

- Readers can pan and zoom the embedded tree
- Signed-in editors see an **Edit tree** link on the embed

## Disabling the extension

**Admin → Extensions** → toggle Family Tree off. Routes return 404, embeds show a disabled notice, and the toolbar/sidebar items disappear.

## Tips

- Link person names to wiki articles with `[[wiki links]]`
- Photos go to the same `/uploads/` folder as other wiki files
