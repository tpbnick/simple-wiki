import { DEFAULT_HOME_PAGE_SLUG, getHomePageSlug } from '$lib/db/index.js'
import { isPublicReadEnabled } from '$lib/env.js'
import { getEnabledExtensionIds, runOnSidebarItems } from '$lib/extensions/server.js'
import { resolveWikiTheme, WIKI_THEME_COOKIE } from '$lib/wiki-theme.js'
import type { LayoutServerLoad } from './$types'

export const load: LayoutServerLoad = async ({ locals, cookies }) => {
  const canReadWiki = isPublicReadEnabled() || !!locals.user
  return {
    user: locals.user,
    theme: resolveWikiTheme(cookies.get(WIKI_THEME_COOKIE)),
    sidebarItems: canReadWiki ? runOnSidebarItems([]) : [],
    enabledExtensionIds: canReadWiki ? getEnabledExtensionIds() : [],
    homePageSlug: canReadWiki ? getHomePageSlug() : DEFAULT_HOME_PAGE_SLUG
  }
}
