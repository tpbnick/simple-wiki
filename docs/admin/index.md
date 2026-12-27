# Admin dashboard

<div class="screenshot" markdown>

![Admin dashboard — Pages tab](../assets/screenshots/admin-pages.png)
_<strong>1.</strong> Default Homepage selector · <strong>2.</strong> One-click Set as homepage button · <strong>3.</strong> Search & New page._

</div>

The admin dashboard at `/admin` is for users with the admin role. Click **Admin** in the header after signing in.

## Tabs

| Tab                | What you do there                                        |
| ------------------ | -------------------------------------------------------- |
| **Pages**          | Set the default homepage, search, view, edit, and delete |
| **Files**          | Browse, preview, rename, and delete uploads              |
| **Recent Changes** | Site-wide edit feed + revision retention settings        |
| **Templates**      | Manage template-namespace pages                          |
| **Extensions**     | Enable or disable bundled extensions                     |
| **Users**          | Create accounts, reset passwords, manage roles, delete   |
| **Backups**        | Download and import wiki backups                         |

## Homepage

Choose which article or help page opens at `/` (and when clicking the wiki logo in the navbar):

- Pick any page from the **Homepage** dropdown at the top of **Admin → Pages**, or
- Click the **home icon** in any page's Actions column to set it in one click

The active homepage shows a **Homepage** badge. If a custom homepage is deleted later, the wiki automatically falls back to `home`.

## Pages

Search and paginate through all pages (100 per page).

| Action              | Notes                                                           |
| ------------------- | --------------------------------------------------------------- |
| **Set as homepage** | Makes this page the default landing page at `/`                 |
| **View** / **Edit** | Open or edit the page                                           |
| **Delete**          | Removes the page (protected pages `home` and `help` are locked) |
| **New page**        | Opens the editor                                                |

## Files

See [Uploads](../editing/uploads.md) for rename and delete behavior.

## Recent Changes

Same feed as `/recent`, plus revision retention controls inline.

## Templates

Lists template-namespace pages. **New template** opens the editor with namespace set to `Template`.

## Change password

The **Password** link in the admin header (and **Change password** on your row in **Admin → Users**) goes to `/admin/change-password`. Any signed-in user can also reach it via ++cmd+k++ / ++ctrl+k++.

## Wiki name

The name shown in the admin UI and backups comes from the `WIKI_NAME` environment variable, set by whoever hosts the wiki.
