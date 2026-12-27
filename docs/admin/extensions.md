# Extensions

<div class="screenshot">

![Admin — Extensions tab](../assets/screenshots/admin-extensions.png)

_<strong>1.</strong> Instant On / Off switch · <strong>2.</strong> Open extension management page._

</div>

Extensions add optional capabilities to Simple-Wiki. Bundled extensions are compiled into the application and toggled on or off from **Admin → Extensions**.

## Admin → Extensions

| Column                                   | Description                                         |
| ---------------------------------------- | --------------------------------------------------- |
| **Name** / **Version** / **Description** | Extension metadata                                  |
| **Enabled**                              | Immediate on/off switch                             |
| **Manage**                               | Link to the extension's management page, if defined |

When an extension is disabled:

- Extension routes return `404` and embedded templates display a disabled-extension notice.
- Associated toolbar buttons and sidebar links are hidden.

## Family Tree

The bundled extension included in production builds:

- `/family-tree` — manage interactive family trees
- `{{FamilyTree|family=slug}}` — embed trees in articles
- Integrated page-editor toolbar popover

See [Family trees](../family-trees.md).

## Developing extensions

Custom extensions are registered in source code. See [CONTRIBUTING.md](https://github.com/tpbnick/simple-wiki/blob/main/CONTRIBUTING.md#extensions) for the extension API.

::: warning Code execution trust
Extensions execute server-side code at startup. Only enable extensions from trusted sources.
:::
