# Templates

Templates are reusable content blocks embedded inside articles, including infoboxes, image galleries, callouts, and custom parameterized layouts.

## Built-in templates

### Infobox

Renders a structured summary panel aligned to the right of the article body:

```markdown
{{Infobox|title=Ada Lovelace|Born=1815|Died=1852|Known for=Computing}}
```

Select **Infobox** in the editor toolbar to open the visual builder, choose a preset (**Basic**, **Person**, or **Country**), upload a header image, and reorder fields by dragging.

### Image box

Renders a multi-column image gallery with captions:

```markdown
{{ImageBox|@img0=photo.jpg|@img0_cap=Front view|columns=2}}
```

Select **Image box** in the editor toolbar to upload images per slot, add captions, configure the column count, and drag to reorder slots.

### Callouts

```markdown
{{Note|Additional context for readers.}}
{{Warning|Important caveat or destructive action notice.}}
```

### Stub banner

```markdown
{{Stub}}
```

Displays a banner indicating the article is incomplete.

## Custom templates

Create a page in the `Template` namespace and invoke it from any article:

```markdown
{{Character|name=Alice|role=Editor}}
```

Example template definition (namespace: `Template`, title: `Character`):

```markdown
**Name:** {{{name}}}
**Role:** {{{role}}}
```

Parameter placeholders use triple braces: `{{{param_name}}}`.

Manage custom templates under **Admin → Templates** or at `/pages?ns=template`.

## Family tree embed

```markdown
{{FamilyTree|family=my-family-slug}}
```

See [Family trees](../family-trees.md).

## Toolbar integration

The editor toolbar provides direct insertion controls for Note, Warning, Infobox, ImageBox, and Family Tree templates.
