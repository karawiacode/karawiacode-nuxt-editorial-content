import { createCachedReader, contentCacheScope } from '../../lib/cache.js'
import { createSectionReader } from '../../lib/section.js'

// Each host registers only its public content routes. Delivery headers belong to the host.
export function editorialSectionHandler(section, operation) {
  const { read, name, getKey } = createSectionReader(section, operation, getQuery)
  const cached = createCachedReader(read, event => {
    const settings = useRuntimeConfig(event).editorialContent
    return {
      storage: useStorage('editorialContentCache'),
      scope: contentCacheScope(settings.namespace, settings.environment, section.source),
      keyParts: [name, getKey(event)],
      maxAge: Number(settings.maxAge),
      staleMaxAge: Number(settings.staleMaxAge),
      state: {}, record() {},
      respond: body => JSON.parse(body),
    }
  })
  return defineEventHandler(event => {
    const settings = useRuntimeConfig(event).editorialContent
    return settings.enabled && ['GET', 'HEAD'].includes(event.method) ? cached(event) : read(event)
  })
}
