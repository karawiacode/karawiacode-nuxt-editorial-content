<script setup>
const props = defineProps({ html: { type: String, default: '' } })
const sections = shallowRef(null)
const introduction = ref('')
const revision = ref(0)

function prepare() {
  // Keep the complete server-rendered article readable for SEO and before
  // hydration. The browser's HTML parser then provides valid, balanced fragments.
  const document = new DOMParser().parseFromString(props.html, 'text/html')
  const root = document.body
  const headings = [...root.querySelectorAll('h2, h3, h4')]
  if (!headings.length) { sections.value = null; return }
  const level = Math.min(...headings.map(heading => Number(heading.tagName.slice(1))))
  const primary = headings.filter(heading => Number(heading.tagName.slice(1)) === level)
  function fragment(start, end) {
    const range = document.createRange()
    if (start) range.setStartAfter(start)
    else range.setStart(root, 0)
    if (end) range.setEndBefore(end)
    else range.setEnd(root, root.childNodes.length)
    const holder = document.createElement('div')
    holder.append(range.cloneContents())
    return holder.innerHTML
  }
  introduction.value = fragment(null, primary[0])
  sections.value = primary.map((heading, index) => ({
    title: heading.textContent,
    level,
    html: fragment(heading, primary[index + 1]),
  }))
  revision.value++
}
onMounted(prepare)
watch(() => props.html, () => { if (import.meta.client) prepare() })
</script>

<template>
  <div class="article-accordion">
    <div v-if="!sections" class="article-accordion__copy" v-html="html" />
    <template v-else>
      <div class="article-accordion__copy article-accordion__introduction" v-html="introduction" />
      <details v-for="(section, index) in sections" :key="`${revision}-${index}`" class="article-accordion__item" open>
        <summary class="article-accordion__header">
          <component :is="`h${section.level}`">{{ section.title }}</component>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </summary>
        <div class="article-accordion__copy article-accordion__body" v-html="section.html" />
      </details>
    </template>
  </div>
</template>

<style scoped>
.article-accordion { width: 100%; color: var(--color-text); font-family: var(--font-family-base); font-size: 1.6rem; font-weight: 400; line-height: 1.7; overflow-wrap: anywhere; }
.article-accordion__item { border-bottom: 1px solid var(--color-border, #e0e0e0); }
.article-accordion__header { display: flex; align-items: center; justify-content: space-between; gap: 1.6rem; padding: 2.2rem 1.6rem; color: var(--color-primary); cursor: pointer; list-style: none; }
.article-accordion__header::-webkit-details-marker { display: none; }
.article-accordion__header::marker { content: ''; }
.article-accordion__header :is(h2, h3, h4) { margin: 0; font: inherit; font-size: 1.5rem; font-weight: 600; line-height: 1.6; letter-spacing: .03rem; }
.article-accordion__header:hover { color: var(--color-primary); }
.article-accordion__header:focus-visible { outline: var(--focus-ring-style); outline-offset: -3px; border-radius: var(--radius-sm); }
.article-accordion__header svg { width: 1.6rem; height: 1.6rem; flex: none; transition: transform .25s ease; }
.article-accordion__item[open] > .article-accordion__header svg { transform: rotate(180deg); }
.article-accordion__body { padding: 0 1.6rem 2.4rem; }
.article-accordion__introduction { padding-inline: 1.6rem; }
.article-accordion__copy :deep(p) { margin-block: 0 1.2rem; font-size: inherit; line-height: inherit; }
.article-accordion__copy :deep(h2), .article-accordion__copy :deep(h3), .article-accordion__copy :deep(h4), .article-accordion__copy :deep(h5), .article-accordion__copy :deep(h6) { margin-block: 1.8rem 1rem; font-family: inherit; font-size: 1.5rem; font-weight: 600; line-height: 1.6; color: var(--color-primary); }
.article-accordion__copy :deep(p > strong:first-child), .article-accordion__copy :deep(p > b:first-child), .article-accordion__copy :deep(dt) { color: var(--color-primary); }
.article-accordion__copy :deep(ul), .article-accordion__copy :deep(ol) { margin-block: 0 1.2rem; padding-inline-start: 2.4rem; }
.article-accordion__copy :deep(li) { margin-block: .6rem; }
.article-accordion__copy :deep(a) { color: var(--color-primary); text-decoration: underline; text-underline-offset: .2em; }
.article-accordion__copy :deep(img) { display: block; max-width: 100%; height: auto; margin-block: 1.6rem; }
.article-accordion__copy :deep(blockquote) { margin: 1.6rem 0; padding-inline-start: 1.6rem; border-inline-start: 2px solid var(--color-primary); }
.article-accordion__copy :deep(table) { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; }
.article-accordion__copy :deep(th), .article-accordion__copy :deep(td) { padding: .8rem; border: 1px solid var(--color-border); }
.article-accordion__copy :deep(section), .article-accordion__copy :deep(.best-practice__field-experience), .article-accordion__copy :deep(.report__statistics) { margin: 0; padding: 0; border: 0; background: transparent; }
.article-accordion__copy :deep(:last-child) { margin-bottom: 0; }
:global([dir="rtl"]) .article-accordion { font-family: var(--font-family-arabic); line-height: 1.9; }
:global([dir="rtl"]) .article-accordion__header :is(h2, h3, h4) { letter-spacing: normal; }
@media (max-width: 600px) { .article-accordion__header { padding-inline: .8rem; } .article-accordion__body, .article-accordion__introduction { padding-inline: .8rem; } }
@media (prefers-reduced-motion: reduce) { .article-accordion__header svg { transition: none; } }
</style>
