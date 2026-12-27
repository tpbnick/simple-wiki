import adapter from '@sveltejs/adapter-node'
import { sveltekit } from '@sveltejs/kit/vite'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { getBuildInfo } from './scripts/git-build-info.mjs'

const buildInfo = getBuildInfo()

/** Client builds stub the Node AsyncLocalStorage module; SSR loads the real implementation. */
function renderContextNodeStub(): Plugin {
  const stubId = '\0render-context-node-stub'
  return {
    name: 'render-context-node-stub',
    enforce: 'pre',
    resolveId(source, _importer, options) {
      if (source.endsWith('render-context.node.js') && !options?.ssr) {
        return stubId
      }
    },
    load(id) {
      if (id !== stubId) return
      return `export const renderContextRunner = {
  getStore: () => ({ context: {}, templateDepth: 0 }),
  withStore: (_store, run) => run()
}`
    }
  }
}

export default defineConfig({
  define: {
    __BUILD_INFO__: JSON.stringify(buildInfo)
  },
  plugins: [
    renderContextNodeStub(),
    tailwindcss(),
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter({
        out: 'build'
      }),
      alias: {
        $lib: 'src/lib',
        $extensions: 'extensions'
      },
      csp: {
        mode: 'auto',
        directives: {
          'default-src': ['self'],
          'script-src': ['self'],
          'style-src': ['self', 'unsafe-inline', 'https://fonts.bunny.net'],
          'img-src': ['self', 'data:', 'blob:'],
          'font-src': ['self', 'https://fonts.bunny.net'],
          'connect-src': ['self'],
          'frame-ancestors': ['none'],
          'base-uri': ['self'],
          'form-action': ['self']
        }
      }
    })
  ],
  ssr: {
    external: ['better-sqlite3']
  },
  optimizeDeps: {
    exclude: ['lucide-svelte']
  }
})
