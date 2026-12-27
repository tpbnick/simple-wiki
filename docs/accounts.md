# Accounts & access

<div class="screenshot">

![Sign-in page](assets/screenshots/login.png)

_Sign-in form at `/login`._

</div>

## Public read vs. private access

By default, **public read access** (`PUBLIC_READ=true`) is enabled so visitors can browse and search the wiki without an account.

For private deployments or instances exposed to the public internet, set `PUBLIC_READ=false` to require authentication for all pages and assets.

## Roles

| Role        | Capabilities                                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| **Visitor** | Read pages, search, and adjust reading preferences (when public read access is enabled)                           |
| **Editor**  | All visitor capabilities, plus creating/editing pages, uploading files, restoring revisions, and using extensions |
| **Admin**   | All editor capabilities, plus user management, backups, extension toggles, and retention limits                   |

::: warning All accounts can edit content
Simple-Wiki does not provide a read-only authenticated role. Only create accounts for users trusted to edit the wiki.
:::

## Signing in

1. Click **Sign in** in the header (or navigate to `/login`).
2. Enter your username and password.
3. Use the visibility toggle inside the password field if needed.

After authenticating, you are redirected back to your previous page (or the URL specified by the `next` query parameter).

## Password requirements

- Minimum length of **8 characters**.
- All new and reset accounts must set a new password upon first sign-in.
- Signed-in users can change their password at `/admin/change-password` (or via <kbd>⌘K</kbd> / <kbd>Ctrl+K</kbd> → **Change password**).
- Administrators can also change their password directly via the **Password** button in the admin header or the **Password** column in **Admin → Users**.

## Signing out

Click **Sign out** in the top-right header to end your current session.

## Access summary

| Action                     | Account required |
| -------------------------- | ---------------- |
| Read pages (public wiki)   | No               |
| Search (public wiki)       | No               |
| View history (public wiki) | No               |
| Create or edit pages       | Yes              |
| Upload files               | Yes              |
| Restore revisions          | Yes              |
| Access Admin dashboard     | Yes (Admin role) |

## Rate limiting

Repeated failed sign-in attempts trigger temporary rate limiting (approximately 15 minutes). Wait for the cooldown window to expire before retrying.
