export default defineNuxtConfig({
  extends: ['@nowara/editorial-content'],
  compatibilityDate: '2025-05-14',
  runtimeConfig: { editorialContent: { namespace: 'projects-example', maxAge: 300 } },
})
