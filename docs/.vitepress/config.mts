import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Simple-Wiki',
  description: 'User guide and documentation for Simple-Wiki',
  base: '/simple-wiki/',
  cleanUrls: true,
  lastUpdated: true,

  head: [['link', { rel: 'icon', type: 'image/png', href: '/simple-wiki/logo.png' }]],

  markdown: {
    config(md) {
      const defaultCodeInline = md.renderer.rules.code_inline
      md.renderer.rules.code_inline = (tokens, idx, options, env, self) => {
        tokens[idx].attrSet('v-pre', '')
        return defaultCodeInline
          ? defaultCodeInline(tokens, idx, options, env, self)
          : self.renderToken(tokens, idx, options)
      }
    }
  },

  themeConfig: {
    logo: '/logo.png',
    siteTitle: 'Simple-Wiki',

    nav: [
      { text: 'Guide', link: '/getting-started/first-login' },
      { text: 'Editing', link: '/editing/basics' },
      { text: 'Admin', link: '/admin/' },
      { text: 'Troubleshooting', link: '/troubleshooting' }
    ],

    sidebar: [
      {
        text: 'Getting Started',
        items: [
          { text: 'Overview', link: '/' },
          { text: 'First login', link: '/getting-started/first-login' },
          { text: 'Navigation', link: '/getting-started/navigation' }
        ]
      },
      {
        text: 'Reading',
        items: [
          { text: 'Reading pages', link: '/reading/pages' },
          { text: 'Search', link: '/reading/search' },
          { text: 'Reading preferences', link: '/reading/preferences' }
        ]
      },
      {
        text: 'Accounts',
        items: [{ text: 'Accounts & access', link: '/accounts' }]
      },
      {
        text: 'Editing',
        items: [
          { text: 'Editing basics', link: '/editing/basics' },
          { text: 'Markdown & wiki links', link: '/editing/markdown' },
          { text: 'Templates', link: '/editing/templates' },
          { text: 'References', link: '/editing/references' },
          { text: 'Uploads', link: '/editing/uploads' }
        ]
      },
      {
        text: 'Features',
        items: [
          { text: 'Revision history', link: '/history' },
          { text: 'Family trees', link: '/family-trees' }
        ]
      },
      {
        text: 'Administration',
        items: [
          { text: 'Admin dashboard', link: '/admin/' },
          { text: 'Users', link: '/admin/users' },
          { text: 'Backups', link: '/admin/backups' },
          { text: 'Extensions', link: '/admin/extensions' }
        ]
      },
      {
        text: 'Support',
        items: [{ text: 'Troubleshooting', link: '/troubleshooting' }]
      }
    ],

    search: {
      provider: 'local'
    },

    editLink: {
      pattern: 'https://github.com/tpbnick/simple-wiki/edit/main/docs/:path',
      text: 'Edit this page on GitHub'
    },

    socialLinks: [{ icon: 'github', link: 'https://github.com/tpbnick/simple-wiki' }],

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Simple-Wiki Documentation'
    }
  }
})
