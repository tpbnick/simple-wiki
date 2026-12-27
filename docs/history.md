# Revision history

<div class="screenshot">

![Page revision history](assets/screenshots/history.png)

_<strong>1.</strong> Expandable revision row with summary & timestamp · <strong>2.</strong> Line-by-line diff & Restore button (signed-in users)._

</div>

Every save records a new revision snapshot, allowing you to inspect changes over time and restore prior versions.

## Per-page history

Click **History** in the article header (available to visitors when public read access is enabled).

Revisions are listed newest-first. Select any entry to expand:

- The edit timestamp and summary
- A line-by-line diff against the subsequent version (including title changes)

Signed-in users can click **Restore this version** to revert the article. Restoring publishes a **new** revision from the selected snapshot without deleting intervening history.

## Recent changes

<div class="screenshot">

![Site-wide recent changes](assets/screenshots/recent.png)

_<strong>1.</strong> Revision retention settings (admins) · <strong>2.</strong> Day-grouped edits with expandable inline diffs._

</div>

**Recent changes** displays the latest 100 edits across the wiki, grouped by date, with expandable inline diffs.

Access it from **Explore → Recent changes** (`/recent`) or **Admin → Recent Changes**.

## Revision retention

By default, revisions are retained indefinitely. Administrators can configure a per-page limit:

1. Open **Admin → Recent Changes** (or `/recent` → **Settings**).
2. Set **Max revisions per page** (leave blank for unlimited retention).
3. Save the setting.

When a limit is active, the oldest revisions beyond the cap are pruned automatically. Live page content is unaffected.

## Edit summaries

Although optional, concise edit summaries appear in both per-page history and the site-wide recent changes feed, making audits and rollbacks easier to follow.

## Notes

- Restoring an older revision appends a new revision rather than erasing history.
- Resolving an edit conflict via **Reload latest** or **Overwrite with mine** preserves the complete revision log.
