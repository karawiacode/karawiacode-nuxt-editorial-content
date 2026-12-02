export function createEventsSection({
  editorialCategoryMap,
  wpFetch,
  documentMedia,
  eventFeaturedImage,
  formatEventDates,
  shapeEventPost,
  editorialCategoryQuery,
  canonicalEventQuery,
  isAllEvents,
  checkedTotalPages,
  validateCompleteScan,
  normalizePaginatedQuery,
  asLocale,
  asPositiveInt,
  asSafeSlug,
  decodeHtmlEntities,
  sanitizeCmsHtml,
  stripHtmlToText,
}) {
  return {
    id: 'events',
    collection: '/event',
    fetch: wpFetch,
    missing: 'Event not found',
    list: {
      normalize: query => ({
        lang: asLocale(query.lang),
        categoryId: asPositiveInt(query.category_id, 0, 999999999) || null,
        fetchAll: isAllEvents(query),
        ...normalizePaginatedQuery(canonicalEventQuery(query)),
      }),
      query: ({ lang, categoryId, fetchAll, perPage, page }) => ({
        lang, per_page: fetchAll ? 100 : perPage, page: fetchAll ? 1 : page,
        orderby: 'date', order: 'desc', ...editorialCategoryQuery('event', categoryId),
      }),
      all: input => input.fetchAll,
      pageCount: checkedTotalPages,
      validate: validateCompleteScan,
      async map(allPosts, { lang }, event, pagination) {
        const categoryIds = [
          ...new Set((allPosts ?? []).flatMap((post) => post.event_category || [])),
        ];
        const categorySlugMap = await editorialCategoryMap(event, 'event', categoryIds, lang);
        const media = await documentMedia(allPosts.map(post => post.featured_media));

        const events = allPosts
          .map(post => shapeEventPost(post, lang, categorySlugMap, media))
          .sort((a, b) => b.eventTimestamp - a.eventTimestamp);

        return {
          events,
          pagination,
        };
      },
    },
    detail: {
      normalize(query) {
        const slug = query.slug ? asSafeSlug(query.slug) : ''
        if (!slug) throw Object.assign(new Error('Slug parameter is required'), { statusCode: 400, statusMessage: 'Slug parameter is required' })
        return { lang: asLocale(query.lang), slug }
      },
      query: input => ({ ...input, per_page: 1 }),
      async map(post, { lang }, event) {
        const categoryIds = post.event_category || [];
        const categorySlugMap = await editorialCategoryMap(event, 'event', categoryIds, lang);
        const featuredImage = eventFeaturedImage(post, await documentMedia([post.featured_media]));

        const rawContent = post.acf?.content || post.content?.rendered || ""

        // Extract gallery images (upgraded to full size) then strip them from content
        const gallery = extractImages(rawContent, decodeHtmlEntities)
        const cleanContent = sanitizeCmsHtml(stripImages(rawContent))

        const shapedEvent = {
          id: post.id,
          slug: post.slug,
          title: decodeHtmlEntities(post.title?.rendered || "Untitled"),
          content: cleanContent,
          excerpt: stripHtmlToText(post.excerpt?.rendered || ""),
          location: decodeHtmlEntities(post.acf?.location || '') || null,
          ...formatEventDates(post.acf?.start_date, post.acf?.end_date, lang),
          image: featuredImage || (post.acf?.featured_image?.url
            ? {
                id: post.acf.featured_image.ID,
                src: post.acf.featured_image.url,
                alt: decodeHtmlEntities(post.acf.featured_image.alt || post.title?.rendered || "Event image"),
              }
            : null),
          gallery,
          categoryIds,
          categorySlug: getCategorySlug(categoryIds, categorySlugMap, lang),
        };

        return {
          event: shapedEvent,
        };
      },
    },
  }
}

/**
 * Strips the WordPress auto-generated size suffix from an image URL.
 * e.g. "image-300x200.jpg" → "image.jpg"
 * e.g. "image-768x512-1-300x200.jpg" → "image-768x512-1.jpg"
 * This ensures gallery images are always served at full resolution.
 */
function getFullSizeUrl(src) {
  return src.replace(/-\d+x\d+(\.\w+)$/, '$1')
}

/**
 * Extracts all <img> tags from an HTML/text string and returns them
 * as a clean array of { src, alt } objects with full-size URLs.
 */
function extractImages(content, decodeHtmlEntities) {
  const imgRegex = /<img\s+[^>]*src="([^"]+)"[^>]*>/gi
  const altRegex = /alt="([^"]*)"/i

  const images = []
  let match

  while ((match = imgRegex.exec(content)) !== null) {
    const tag = match[0]
    const src = getFullSizeUrl(match[1])
    const alt = decodeHtmlEntities((tag.match(altRegex) || [])[1] || "")
    images.push({ src, alt })
  }

  return images
}

/**
 * Removes all <img> tags from a content string, then collapses
 * any excess blank lines produced by their removal.
 */
function stripImages(content) {
  return content
    .replace(/<img\s+[^>]*>/gi, "")
    .replace(/(\r\n|\n){3,}/g, "\n\n")
    .trim()
}

function getCategorySlug(categoryIds = [], categorySlugMap, lang) {
  for (const id of categoryIds) {
    const slug = categorySlugMap.get(id)
    if (slug && isLocaleSlug(slug, lang)) return slug
  }
  return "all"
}

function isLocaleSlug(slug, lang) {
  if (!slug) return false
  if (lang === "ar") return !slug.endsWith("-en")
  return !slug.endsWith("-ar") && !slug.match(/[\u0600-\u06FF]/)
}

