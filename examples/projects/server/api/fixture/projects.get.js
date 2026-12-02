// Local WordPress-shaped fixture for running this example without credentials.
export default defineEventHandler(event => {
  const query = getQuery(event)
  const rows = [{ slug: 'water-access', title: { rendered: 'Water access' }, partner: 'Village association' }]
  const data = query.slug ? rows.filter(row => row.slug === query.slug) : rows
  setResponseHeader(event, 'x-wp-total', String(data.length))
  return Number(query.page || 1) === 1 ? data : []
})
