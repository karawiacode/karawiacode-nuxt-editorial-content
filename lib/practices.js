export function createPracticesSection({
  wpFetch,
  documentLocale,
  documentMedia,
  asSafeSlug,
  sanitizeCmsHtml,
  stripHtmlToText,
  bestPracticeImages,
  bestPracticeVideos,
  normalizePracticeListQuery,
  editorialCategoryQuery,
  normalizeMediaPaths,
}) {
  return {
    id: 'practices',
    collection: '/best-practices',
    fetch: wpFetch,
    missing: 'Best practice not found',
    list: {
      normalize: normalizePracticeListQuery,
      query: ({ lang, categoryId, preview, page, perPage }) => ({
        lang,
        page,
        per_page: perPage,
        orderby: preview ? 'date' : 'menu_order',
        order: preview ? 'desc' : 'asc',
        _fields: 'id,slug,title,excerpt,featured_media,practice_category',
        ...editorialCategoryQuery('practice', categoryId),
      }),
      async map(data, input, event, pagination) {
        const media = await documentMedia(data.map(post => post.featured_media))
        return {
          practices: data.map(post => {
            const image = media.get(post.featured_media)
            return {
              id: post.id,
              slug: post.slug,
              categoryIds: post.practice_category || [],
              title: stripHtmlToText(post.title?.rendered || ''),
              excerpt: stripHtmlToText(post.excerpt?.rendered || ''),
              image: image?.type?.startsWith('image/') ? { src: image.src, alt: image.alt } : null,
            }
          }),
          pagination,
        }
      },
    },
    detail: {
      normalize: query => ({ lang: documentLocale(query.lang), slug: asSafeSlug(query.slug) }),
      query: input => ({ ...input, per_page: 1, orderby: 'menu_order', order: 'asc' }),
      async map(post) {
        const image = (await documentMedia([post.featured_media])).get(post.featured_media)
        const content = typeof post.acf?.fiche_content === 'string' ? post.acf.fiche_content : ''
        const videos = bestPracticeVideos(post.acf?.videoslinks, post.acf?.media)
        return { practice: {
          id: post.id,
          slug: post.slug,
          image: image?.type?.startsWith('image/') ? { src: image.src, alt: image.alt } : null,
          title: stripHtmlToText(post.title?.rendered || ''),
          excerpt: stripHtmlToText(post.excerpt?.rendered || ''),
          content: sanitizeCmsHtml(normalizeMediaPaths(content)),
          gallery: bestPracticeImages(post.acf?.imageslinks),
          videos,
          video: videos[0] || null,
        } }
      },
    },
  }
}
