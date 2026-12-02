export const projects = {
  id: 'projects', source: 'projects-fixture', collection: '/api/fixture/projects', missing: 'Project not found',
  async fetch(path, { query }) {
    const response = await $fetch.raw(path, { query })
    return { data: response._data, pagination: { total: Number(response.headers.get('x-wp-total')) } }
  },
  list: {
    normalize: query => ({ page: Math.max(1, Number.parseInt(query.page, 10) || 1) }),
    query: input => input,
    map: (rows, input, event, pagination) => ({ projects: rows.map(project), pagination }),
  },
  detail: {
    normalize: query => ({ slug: String(query.slug || '') }),
    query: input => ({ ...input, per_page: 1 }),
    map: row => ({ project: project(row) }),
  },
}

function project(row) {
  return { slug: row.slug, title: row.title.rendered, partner: row.partner }
}
