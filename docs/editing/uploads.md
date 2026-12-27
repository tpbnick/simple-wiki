# Uploads

Authenticated users can upload images and file attachments directly from the editor.

## Uploading from the editor

- **Upload button** — select a file to upload and insert its Markdown reference at the cursor:
  - Images: `![filename](url)`
  - Other files: `[filename](url)`
- **Drag and drop** — drop a file onto the Markdown editor pane to upload and insert its link.
- **Infobox & Image box editors** — each image slot provides a dedicated upload control.

Family tree person photos use the same upload storage. See [Family trees](../family-trees.md).

## Referencing uploads in Markdown

Uploaded files are served from `/uploads/[filename]`:

```markdown
![Diagram](/uploads/diagram.png)
[Download PDF](/uploads/report.pdf)
```

## Managing files

Under **Admin → Files**, administrators can filter, preview, rename, and delete uploads. Renaming an uploaded file automatically updates references across existing wiki pages.
