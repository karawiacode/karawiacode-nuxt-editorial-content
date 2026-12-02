import test from 'node:test'
import assert from 'node:assert/strict'
import { contentCacheScope, createCachedReader } from '../lib/cache.js'

test('shared storage isolates apps, environments, content sources, and scoped clearing', async () => {
  const entries = new Map([['notification', 'untouched']])
  const storage = {
    getItem: key => entries.get(key), setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key),
  }
  let calls = 0
  const reader = createCachedReader(event => ({ venue: event.app, revision: ++calls }), event => ({
    storage, scope: contentCacheScope(event.app, event.environment, event.source),
    keyParts: ['events-detail', { lang: 'fr', slug: 'open-day' }], maxAge: 60, staleMaxAge: 60,
    state: {}, record() {}, respond: (body, status) => ({ ...JSON.parse(body), status }),
  }))
  const a = { app: 'nowara', environment: 'production', source: 'wp-a' }
  const b = { ...a, app: 'projects' }
  const [first, second] = await Promise.all([reader(a), reader(b)])
  assert.equal(first.venue, 'nowara')
  assert.equal(second.venue, 'projects')
  assert.equal((await reader(a)).status, 'HIT')
  assert.equal((await reader({ ...a, environment: 'staging' })).status, 'MISS')
  assert.equal((await reader({ ...a, source: 'wp-b' })).status, 'MISS')
  const prefix = contentCacheScope(a.app, a.environment, a.source) + ':'
  for (const key of entries.keys()) if (key.startsWith(prefix)) entries.delete(key)
  assert.equal((await reader(a)).status, 'MISS')
  assert.equal((await reader(b)).status, 'HIT')
  assert.equal(entries.get('notification'), 'untouched')
})
