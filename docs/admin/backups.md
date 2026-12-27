# Backups

<div class="screenshot">

![Admin — Backups tab](../assets/screenshots/admin-backups.png)

_<strong>1.</strong> Download backup (with optional uploads & markdown) · <strong>2.</strong> Import backup with explicit overwrite confirmation._

</div>

**Admin → Backups** allows administrators to export portable wiki snapshots and restore from previous archives.

## Exporting a backup

Click **Download backup** to generate a `.zip` archive containing:

- `wiki.db` — SQLite database snapshot (always included)
- `manifest.txt` — wiki name, application version, and export timestamp
- **Uploaded files** — optional (the UI warns when upload storage is large, as archives are assembled in memory)
- **`markdown/` folder** — optional raw page exports with YAML frontmatter

Store exported archives off-host or on separate storage media.

## Importing a backup

Importing replaces the live `wiki.db` database with the database from the archive:

1. Select a backup `.zip` file.
2. Optionally enable **Restore uploaded files from backup** to merge files from the archive.
3. Check **I understand this will permanently replace the current database** and click **Import backup**.
4. In the confirmation dialog (which includes a direct link to download a current backup first), type **`I understand`** and click **Replace database**.

During the database swap, other requests briefly receive HTTP **503 Service Unavailable**. If validation or swap fails, the previous database is rolled back automatically.

### Upload merge behavior

| Condition                         | Result           |
| --------------------------------- | ---------------- |
| File exists in backup and on disk | Overwritten      |
| File exists only in backup        | Added            |
| File exists only on disk          | Preserved (kept) |

## Best practices

- Export a backup before importing an archive or upgrading versions.
- Include uploaded files if your wiki relies on local image or file attachments.
- Enable the Markdown export option for portable, plain-text archival outside SQLite.
- Verify restores periodically against a test instance.
