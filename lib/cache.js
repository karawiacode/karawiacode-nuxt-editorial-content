import { createHash } from 'node:crypto'

export function contentCacheScope(namespace, environment, source) {
  if (!namespace || !source) throw new Error('Content caching requires an app namespace and content source')
  return 'editorial-' + createHash('sha256').update(JSON.stringify([namespace, environment, source])).digest('hex')
}

const pending = new Map()
const MAX_PENDING = 128
const MAX_WAITERS = 256
let waiters = 0
const unavailable = () => Object.assign(new Error('Public cache is busy'), { statusCode: 503 })

export function createCachedReader(handler, options) {
  return async event => {
    const { storage, scope, keyParts, maxAge, staleMaxAge, state, record, respond } = await options(event)
    const key = scope + ':' + createHash('sha256').update(JSON.stringify(keyParts)).digest('hex')
    const cached = await storage.getItem(key)
    const age = cached ? Date.now() - cached.cachedAt : Infinity
    if (cached && age >= 0 && age < maxAge * 1000) {
      return respond(cached.body, 'HIT', Math.max(0, Math.floor(maxAge - age / 1000)))
    }
    const stale = cached && age >= 0 && age < (maxAge + staleMaxAge) * 1000
    if (cached && !stale) await storage.removeItem(key)
    state.refresh = 'started'
    let joined = false
    try {
      let work = pending.get(key)
      if (work) {
        if (waiters >= MAX_WAITERS) throw unavailable()
        waiters++
        joined = true
      } else {
        if (pending.size >= MAX_PENDING) throw unavailable()
        work = (async () => {
          const value = await handler(event)
          const status = event.node?.res?.statusCode || 200
          if (status < 200 || status >= 300) throw Object.assign(new Error('Public upstream response failed'), { statusCode: status })
          // Public handlers must not start setting private response state.
          const headers = event.node?.res
          if (headers?.getHeader?.('set-cookie') || /private/i.test(headers?.getHeader?.('cache-control') || '')) {
            throw Object.assign(new Error('Private response in public cache'), { statusCode: 500, authFailure: true })
          }
          const body = JSON.stringify(value)
          if (body === undefined) throw Object.assign(new Error('Invalid public response'), { statusCode: 502 })
          const stale = /no-store/i.test(headers?.getHeader?.('cache-control') || '')
          if (!stale) await storage.setItem(key, { body, cachedAt: Date.now() })
          return { body, stale }
        })().finally(() => pending.delete(key))
        pending.set(key, work)
      }
      const result = await work
      state.refresh = 'complete'
      return respond(result.body, result.stale ? 'STALE' : joined ? 'COALESCED' : cached ? 'REVALIDATED' : 'MISS', maxAge)
    } catch (error) {
      state.refresh = 'failed'
      const status = Number(error.statusCode || error.response?.status) || 502
      if (error.authFailure || status === 401 || status === 403) {
        await storage.removeItem(key)
        throw error
      }
      // Recheck retention after the refresh, which may have taken many seconds.
      if (stale && Date.now() - cached.cachedAt < (maxAge + staleMaxAge) * 1000 && (status >= 500 || status === 429)) {
        record({ type: 'refresh-failure', status })
        return respond(cached.body, 'STALE', 0)
      }
      throw error
    } finally {
      if (joined) waiters--
    }
  }
}
