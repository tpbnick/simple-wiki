import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  resolve: {
    alias: {
      $lib: path.resolve(import.meta.dirname, 'src/lib'),
      $extensions: path.resolve(import.meta.dirname, 'extensions'),
      '$app/env/public': path.resolve(import.meta.dirname, 'src/lib/test/env-dynamic-public.ts'),
      '$app/env': path.resolve(import.meta.dirname, 'src/lib/test/app-environment.ts')
    }
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'extensions/**/*.test.ts']
  }
})
