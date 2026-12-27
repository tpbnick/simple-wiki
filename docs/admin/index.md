# Admin dashboard

<div class="screenshot">

![Admin dashboard — Pages tab](../assets/screenshots/admin-pages.png)

_<strong>1.</strong> Default Homepage selector · <strong>2.</strong> One-click Set as homepage button · <strong>3.</strong> Search & New page._

</div>

The admin dashboard at `/admin` is available to accounts with the **Admin** role via the **Admin** link in the header.

## Sections

| Tab                | Purpose                                                    |
| ------------------ | ---------------------------------------------------------- |
| **Pages**          | Configure the default homepage, search, view, edit, delete |
| **Files**          | Filter, preview, rename, and delete uploaded files         |
| **Recent Changes** | Site-wide edit feed and revision retention settings        |
| **Templates**      | Manage template-namespace pages                            |
| **Extensions**     | Enable or disable bundled extensions                       |
| **Users**          | Create accounts, reset passwords, manage roles, and delete |
| **Backups**        | Export and restore wiki archives                           |

## Homepage

Configure which article or help page loads at `/` and when clicking the wiki logo:

- Select a page from the **Homepage** dropdown at the top of **Admin → Pages**, or
- Click the **home icon** in any page row under **Actions**.

The active landing page displays a **Homepage** badge. If a custom homepage is deleted, Simple-Wiki automatically falls back to `home`.

## Pages

Browse, search, and paginate through all content pages (100 per page).

| Action              | Behavior                                                        |
| ------------------- | --------------------------------------------------------------- |
| **Set as homepage** | Assigns the page as the default landing page at `/`             |
| **View** / **Edit** | Opens the article or its Markdown editor                        |
| **Delete**          | Deletes the page (protected pages `home` and `help` are locked) |
| **New page**        | Opens the editor for a new article                              |

## Files

See [Uploads](../editing/uploads.md) for file preview, inline rename, and deletion behavior.

## Recent Changes

Displays the same site-wide revision feed as `/recent`, alongside inline revision retention settings.

## Templates

Lists all pages in the `Template` namespace. **New template** opens the editor pre-selected to the `Template` namespace.

## Change password

Click **Password** in the admin header (or **Change password** on your own row in **Admin → Users**) to open the in-page Change password modal. Any signed-in user can also access `/admin/change-password` directly or via <kbd>⌘K</kbd> / <kbd>Ctrl+K</kbd>.

## Wiki name

The display name shown in the admin dashboard and backup manifests is configured via the `WIKI_NAME` environment variable.
