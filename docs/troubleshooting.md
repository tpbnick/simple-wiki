# Troubleshooting

## Authentication

| Issue                          | Resolution                                                                                                                                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Forgotten admin password       | In Docker: `docker exec -u wiki <container> node scripts/reset-password.mjs admin`. Locally: `bun run reset-password -- admin`. For a fresh install, check first-boot logs. |
| "Invalid username or password" | Verify credentials and check Caps Lock. Usernames are case-sensitive.                                                                                                       |
| Redirected to change password  | Expected on first sign-in or after a password reset — set a new password at `/admin/change-password`.                                                                       |
| "Too many login attempts"      | Rate limiting is active; wait approximately 15 minutes before retrying.                                                                                                     |
| Login required to read pages   | `PUBLIC_READ` is disabled (`PUBLIC_READ=false`). Sign in, or enable `PUBLIC_READ=true` in server configuration.                                                             |

## Saving pages

| Issue               | Resolution                                                                      |
| ------------------- | ------------------------------------------------------------------------------- |
| Edit conflict       | Choose **Reload latest** or **Overwrite with mine** on the conflict banner.     |
| Content too large   | Raw Markdown content is capped at 2 MB per save (uploaded files are separate).  |
| Not signed in       | Sign in before saving edits.                                                    |
| "Too many requests" | Request rate limit reached; wait a minute and retry.                            |
| Duplicate page      | A page with that slug already exists — open and edit the existing page instead. |

## Images and links

| Issue                | Resolution                                                                   |
| -------------------- | ---------------------------------------------------------------------------- |
| Broken image         | Check **Admin → Files** to confirm the uploaded asset has not been deleted.  |
| Red wiki link        | The target page does not exist yet — select it while signed in to create it. |
| Cannot delete a file | Remove remaining references to the file from wiki articles before deleting.  |

## Search

- Header search suggestions appear after entering at least three characters.
- Full-text search indexes pages in the `Article` and `Help` namespaces.

## Revision history

| Issue                       | Resolution                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| "Diff too large to display" | The revision is stored normally, but the diff exceeds inline display limits. Restore still works. |
| Cannot restore a revision   | Confirm you are signed in, then refresh the history page and retry.                               |

## Family trees

| Issue             | Resolution                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| Embed is empty    | Confirm **Family Tree** is enabled in **Admin → Extensions** and verify the `family=` slug matches a tree. |
| Changes not saved | Click **Save** (or press <kbd>⌘S</kbd> / <kbd>Ctrl+S</kbd>) in the tree editor before leaving the page.    |
| Edit conflict     | Select **Reload latest** or **Overwrite with mine** on the conflict banner.                                |

## Backup imports

| Issue             | Resolution                                                                                           |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| Import fails      | Ensure the archive is a valid Simple-Wiki backup `.zip` and complete both confirmation prompts.      |
| 413 / too large   | Increase `BODY_SIZE_LIMIT` (default `512M` with `bun run start` / Docker) and restart the server.    |
| 503 during import | Expected while the database swap runs; wait a few seconds and refresh.                               |
| Missing uploads   | Enable **Restore uploaded files from backup** during import. Existing files not in the zip are kept. |

## Browser behavior

| Issue                 | Resolution                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------- |
| Blank or stale page   | Perform a hard refresh (<kbd>⌘⇧R</kbd> on macOS, <kbd>Ctrl+Shift+R</kbd> on Windows/Linux). |
| Reading settings lost | Preferences are stored per browser and do not sync across devices or profiles.              |
| Theme resets          | Confirm cookies are enabled for the site.                                                   |

## Additional resources

- Built-in reference page at `/wiki/help`
- Deployment and configuration docs in the [project README](https://github.com/tpbnick/simple-wiki)
- Issue tracker on [GitHub](https://github.com/tpbnick/simple-wiki/issues)
