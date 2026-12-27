# Revision history

<div class="screenshot" markdown>

![Page revision history](assets/screenshots/history.png)
_<strong>1.</strong> Expandable revision row with summary & timestamp · <strong>2.</strong> Line-by-line diff & Restore button (signed-in users)._

</div>

Every time you save a page, Simple-Wiki stores a new revision. You can look back at older versions, see what changed, and restore an earlier state if you need to.

## Per-page history

On any article, click **History** in the top-right header (visible to visitors when public read is enabled).

The history page lists revisions newest-first. Click any revision to expand:

- When the edit happened and its edit summary
- A line-by-line diff against the next newer version (including title renames)

**Restore this version** is available when you're signed in. Click it, confirm, and the wiki creates a **new** revision from that snapshot — nothing in between is erased.

## Recent changes

<div class="screenshot" markdown>

![Site-wide recent changes](assets/screenshots/recent.png)
_<strong>1.</strong> Revision retention settings (admins) · <strong>2.</strong> Day-grouped edits with expandable inline diffs._

</div>

The **Recent changes** page shows the last 100 edits across the whole wiki, grouped by day. Expand any entry to load its diff.

Open it from **Explore → Recent changes** (`/recent`), or go to **Admin → Recent Changes**.

## Revision retention

By default, every revision is kept forever. Admins can cap how many revisions are stored per page:

1. Go to **Admin → Recent Changes** (or `/recent` → **Settings**)
2. Set **Max revisions per page** — leave blank for unlimited
3. Save

When a limit is set, the oldest revisions are removed automatically. The live page content is not affected.

## Edit summaries

The **Edit summary** field in the editor is optional, but worth using on bigger edits. Summaries show up in both per-page history and recent changes, which makes it much easier to scan what happened.

## Tips

- Restoring never deletes history — it adds a new revision
- If you get a conflict while editing, use **Reload latest** or **Overwrite with mine**. History still shows what changed.
