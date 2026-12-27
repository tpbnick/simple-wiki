# Backups

<div class="screenshot" markdown>

![Admin — Backups tab](../assets/screenshots/admin-backups.png)
_<strong>1.</strong> Download backup (with optional uploads & markdown) · <strong>2.</strong> Import backup with explicit overwrite confirmation._

</div>

**Admin → Backups** lets you download a snapshot of the wiki or restore from one.

## Export

Click **Download backup** for a zip containing:

- `wiki.db` — always included
- `manifest.txt` — wiki name and export date
- **Uploaded files** — optional (the UI warns when that library is large; export loads uploads into memory)
- **`markdown/` folder** — raw page exports with YAML frontmatter — optional

Keep backups somewhere safe, not just on the same machine as the wiki.

## Import

Importing replaces your live `wiki.db` with the one in the backup zip.

1. Choose a backup zip
2. Optionally check **Restore uploaded files from backup** to merge files from the zip
3. Check **I understand this will permanently replace the current database** and click **Import backup**
4. In the confirmation prompt (which also offers a quick link to download a current backup first), type **`I understand`** and click **Replace database**

While the database swaps, other users see a **503** page. It usually takes a few seconds.

If something goes wrong, the import rolls back automatically.

### Upload merge

| Situation                       | What happens           |
| ------------------------------- | ---------------------- |
| File in backup, already on disk | Overwritten            |
| File in backup, not on disk     | Added                  |
| File on disk, not in backup     | **Kept** — not deleted |

## When to back up

- Before importing a backup
- Before bulk edits or upgrades
- Regularly, if people edit the wiki often

## Tips

- Include uploads if your wiki has lots of images
- The markdown export is handy for reading content outside the wiki
- Test a restore on a copy before relying on a backup in production
