// Each operation builds the exact upstream request from normalized public inputs.
export function createSectionReader(section, operation, getQuery) {
  const definition = section[operation]
  function request(event) {
    return definition.normalize(getQuery(event))
  }
  async function read(event) {
    const input = request(event)
    const query = definition.query(input)
    const fetchPage = pageQuery => section.fetch(section.collection, { query: pageQuery })
    const result = await fetchPage(query)
    if (operation === 'detail') {
      if (!result.data.length) {
        throw Object.assign(new Error(section.missing), { statusCode: 404, statusMessage: section.missing })
      }
      return definition.map(result.data[0], input, event)
    }
    let rows = result.data
    if (definition.all?.(input)) {
      const total = definition.pageCount(result.pagination)
      const pages = await Promise.all(Array.from({ length: total - 1 }, (_, i) => fetchPage({ ...query, page: i + 2 })))
      rows = [...rows, ...pages.flatMap(page => page.data)]
      definition.validate(rows, result.pagination)
    }
    return definition.map(rows, input, event, result.pagination)
  }
  return { read, name: section.id + '-' + operation, getKey: request }
}
