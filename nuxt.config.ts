import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  $meta: { name: 'editorial-content' },
  components: [{ path: fileURLToPath(new URL('./app/components', import.meta.url)), pathPrefix: false }],
  runtimeConfig: {
    editorialContent: { namespace: '', environment: 'production', enabled: true, maxAge: 3600, staleMaxAge: 86400 },
  },
  nitro: {
    storage: {
      editorialContentCache: {
        driver: 'lru-cache', max: 256, maxSize: 8 * 1024 * 1024, maxEntrySize: 1024 * 1024,
      },
    },
  },
})
