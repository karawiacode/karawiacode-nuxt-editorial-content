<script setup>
const props = defineProps({
  shareData: Object, links: { type: Array, required: true }, articlePath: String,
  t: { type: Function, required: true }, locale: String,
})
const { shareData, links } = toRefs(props)
const socials = computed(() => [links.value[1], { name: 'instagram', label: 'Instagram' }, links.value[0], links.value[2],
  { name: 'email', label: props.t('sharing.email'), href: shareData.value ? 'mailto:?' + new URLSearchParams({ subject: shareData.value.title, body: shareData.value.url }).toString().replaceAll('+', '%20') : '' }].filter(Boolean))
const panel = ref(null), closeButton = ref(null), manualInput = ref(null)
const open = ref(false), busy = ref(false), message = ref(''), manual = ref(false)
const panelId = useId(), inputId = useId()
let generation = 0, previousOverflow, copiedTimer
function releaseScroll() {
  if (previousOverflow !== undefined) { document.body.style.overflow = previousOverflow; previousOverflow = undefined }
}
function close() { generation++; open.value = false; busy.value = false; clearTimeout(copiedTimer) }
function toggle() {
  if (open.value) return close()
  message.value = ''; manual.value = false; open.value = true
}
watch([open, panel], () => {
  if (!panel.value) return
  if (open.value && !panel.value.open) {
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.value.showModal()
    closeButton.value?.focus({ preventScroll: true })
  } else if (!open.value && panel.value.open) { panel.value.close(); releaseScroll() }
}, { flush: 'post' })
async function copyLink(instagram = false) {
  if (!shareData.value || busy.value) return
  const request = generation
  busy.value = true; message.value = ''; manual.value = false; clearTimeout(copiedTimer)
  try {
    await navigator.clipboard.writeText(shareData.value.url)
    if (request !== generation) return
    message.value = instagram ? 'sharing.instagramCopied' : 'sharing.copied'
    if (!instagram) copiedTimer = setTimeout(() => { message.value = '' }, 1800)
  } catch {
    if (request !== generation) return
    manual.value = true
    message.value = instagram ? 'sharing.instagramManual' : 'sharing.manualCopy'
    await nextTick(); manualInput.value?.focus(); manualInput.value?.select()
  } finally { if (request === generation) busy.value = false }
}
async function instagram() {
  if (!shareData.value || busy.value) return
  if (typeof navigator.share !== 'function' || (navigator.canShare && !navigator.canShare(shareData.value))) return copyLink(true)
  const request = generation
  busy.value = true; message.value = ''
  try {
    await navigator.share(shareData.value)
    if (request === generation) close()
  } catch (error) {
    if (request === generation && error?.name !== 'AbortError') message.value = 'sharing.failed'
  } finally { if (request === generation) busy.value = false }
}
watch(() => props.articlePath, close)
onBeforeUnmount(() => { close(); panel.value?.close(); releaseScroll() })
</script>

<template>
  <div class="article-actions">
    <slot name="save" />
    <button v-if="shareData" type="button" class="article-actions__trigger" aria-haspopup="dialog" :aria-expanded="open" :aria-controls="panelId" @click="toggle">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" /></svg>
      {{ t('sharing.share') }}
    </button>
    <Teleport to="body">
      <dialog v-if="shareData" :id="panelId" ref="panel" class="article-actions__panel" :lang="locale" :dir="locale === 'ar' ? 'rtl' : 'ltr'" :aria-labelledby="`${panelId}-title`" :aria-describedby="`${panelId}-description`"
        @cancel.prevent="close" @close="!panel?.open && (releaseScroll(), close())" @click.self="close" @keydown.esc.prevent.stop="close">
        <span class="article-actions__badge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 8H7a4 4 0 0 0 0 8h2m6-8h2a4 4 0 0 1 0 8h-2M8 12h8" stroke-linecap="round" /></svg></span>
        <button ref="closeButton" type="button" class="article-actions__close" :aria-label="t('sharing.close')" @click="close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" stroke-linecap="round" /></svg></button>
        <div class="article-actions__panel-content">
          <h2 :id="`${panelId}-title`" class="article-actions__title">{{ t('sharing.title') }}</h2>
          <p :id="`${panelId}-description`" class="article-actions__subtitle">{{ t('sharing.description') }}</p>
          <label :for="inputId" class="article-actions__label">{{ t('sharing.link') }}</label>
          <div class="article-actions__link-row" :class="{ 'article-actions__manual': manual }">
            <input :id="inputId" ref="manualInput" class="article-actions__link-input" type="url" :value="shareData.url" readonly dir="ltr" @focus="$event.target.select()" />
            <button type="button" class="article-actions__copy" data-share="copy" :disabled="busy" :aria-label="t('sharing.copy')" @click="copyLink()">
              <span v-if="message === 'sharing.copied'" class="article-actions__tooltip" aria-hidden="true">{{ t('sharing.copied') }}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="3" /><path d="M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1" /></svg>
            </button>
          </div>
          <p class="article-actions__status" role="status" aria-live="polite">{{ message ? t(message) : '' }}</p>
          <p class="article-actions__label article-actions__social-label">{{ t('sharing.shareTo') }}</p>
          <div class="article-actions__socials">
            <component :is="social.name === 'instagram' ? 'button' : 'a'" v-for="social in socials" :key="social.name" :type="social.name === 'instagram' ? 'button' : undefined"
              class="article-actions__social" :href="social.href" :data-share="social.name" :target="social.href?.startsWith('https:') ? '_blank' : undefined" :rel="social.href?.startsWith('https:') ? 'noopener noreferrer' : undefined"
              :disabled="social.name === 'instagram' ? busy : undefined" :aria-label="social.name === 'instagram' ? t('sharing.instagramAction') : t('sharing.via', { platform: social.label })" :aria-describedby="social.name === 'instagram' ? `${panelId}-hint` : undefined" @click="social.name === 'instagram' ? instagram() : close()">
              <span class="article-actions__social-icon" :class="`article-actions__social-icon--${social.name}`"><slot name="icon" :platform="social.name" /></span>
              <span>{{ social.label }}</span>
            </component>
          </div>
          <p :id="`${panelId}-hint`" class="article-actions__sr">{{ t('sharing.instagramHint') }}</p>
        </div>
      </dialog>
    </Teleport>
  </div>
</template>

<style scoped>
.article-actions { display: flex; align-items: flex-start; flex-wrap: wrap; gap: 1rem; width: 100%; color: var(--color-primary); }
.article-actions__trigger { display: inline-flex; align-items: center; justify-content: center; gap: .8rem; min-height: 4.4rem; padding: .8rem 1.4rem; border: 1px solid var(--color-primary-20); border-radius: var(--radius-sm); background: var(--color-white); color: inherit; font: inherit; font-size: var(--fs-sm); line-height: 1.4; cursor: pointer; }
.article-actions__trigger:hover, .article-actions__trigger[aria-expanded="true"] { background: var(--color-primary-10); border-color: var(--color-primary); }
.article-actions__panel { box-sizing: border-box; position: fixed; inset: 0; width: min(38rem, calc(100vw - 3.2rem)); max-width: none; max-height: calc(100dvh - 8rem); margin: auto; padding: 0; overflow: visible; border: 0; border-radius: 2rem; background: var(--color-white); color: var(--color-text); font-family: var(--font-family-base); box-shadow: 0 1rem 4rem rgb(0 0 0 / 12%); text-align: center; }
.article-actions__panel::backdrop { background: rgb(8 24 15 / 40%); }
.article-actions__panel[open] { animation: share-open .25s ease both; }
.article-actions__panel-content { max-height: calc(100dvh - 8rem); overflow-y: auto; box-sizing: border-box; padding: 5rem 2.8rem 3rem; border-radius: inherit; }
.article-actions__badge { position: absolute; top: -2.8rem; left: calc(50% - 2.8rem); display: grid; place-items: center; width: 5.6rem; height: 5.6rem; border-radius: 50%; background: #f3f4f7; color: #6b7280; box-shadow: 0 .2rem .8rem rgb(0 0 0 / 6%); }
.article-actions__badge svg { width: 2.6rem; height: 2.6rem; }
.article-actions__close { position: absolute; top: 1.2rem; inset-inline-end: 1.2rem; display: grid; place-items: center; width: 3.6rem; height: 3.6rem; padding: .9rem; border: 0; border-radius: 50%; background: transparent; color: #6b7280; cursor: pointer; }
.article-actions__close:hover { background: #f3f4f6; color: var(--color-text); }
.article-actions__close svg { width: 1.8rem; height: 1.8rem; }
.article-actions__title { margin: 0 0 .8rem; font-size: 2.2rem; font-weight: 700; line-height: 1.4; color: var(--color-text); }
.article-actions__subtitle { margin: 0 0 2.8rem; font-size: 1.5rem; line-height: 1.5; color: var(--color-text-secondary); }
.article-actions__label { display: block; margin: 0 0 1rem; text-align: start; font-size: 1.5rem; font-weight: 600; line-height: 1.5; }
.article-actions__link-row { display: flex; align-items: center; gap: .8rem; padding: .8rem 1.2rem; border-radius: 1.2rem; background: #f5f6f8; }
.article-actions__link-input { flex: 1; min-width: 0; width: 100%; padding: .4rem 0; border: 0; background: transparent; font: inherit; font-size: 1.4rem; color: var(--color-text); text-overflow: ellipsis; }
.article-actions__copy { position: relative; display: grid; place-items: center; flex: none; width: 3.6rem; height: 3.6rem; padding: .8rem; border: 0; border-radius: .8rem; background: transparent; color: #6b7280; cursor: pointer; }
.article-actions__copy:hover { background: #e5e7eb; color: var(--color-text); }
.article-actions__copy svg { width: 2rem; height: 2rem; }
.article-actions__tooltip { position: absolute; bottom: calc(100% + .6rem); inset-inline-end: 0; width: max-content; padding: .4rem 1rem; border-radius: .6rem; background: var(--color-text); color: #fff; font-size: 1.1rem; white-space: nowrap; pointer-events: none; }
.article-actions__status { margin: .8rem 0 0; color: var(--color-primary); font-size: 1.3rem; line-height: 1.5; }
.article-actions__status:empty { display: none; }
.article-actions__social-label { margin-top: 2.6rem; margin-bottom: 1.4rem; text-align: center; }
.article-actions__socials { display: flex; justify-content: space-between; gap: .8rem; }
.article-actions__social { display: flex; flex-direction: column; align-items: center; gap: .6rem; min-width: 0; padding: 0; border: 0; background: transparent; color: var(--color-text-secondary); font: inherit; font-size: 1.2rem; font-weight: 500; text-decoration: none; cursor: pointer; }
.article-actions__social-icon { display: grid; place-items: center; width: 4.8rem; height: 4.8rem; border-radius: 50%; color: #fff; transition: transform .15s ease; }
.article-actions__social:hover .article-actions__social-icon { transform: translateY(-3px); }
.article-actions__social-icon--facebook { background: #1877f2; }
.article-actions__social-icon--instagram { background: linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888); }
.article-actions__social-icon--whatsapp { background: #128c4a; }
.article-actions__social-icon--x { background: #111; }
.article-actions__social-icon--email { background: #ea4335; }
.article-actions__panel :disabled { opacity: .6; cursor: wait; }
.article-actions :is(button, a):focus-visible, .article-actions__panel :is(button, a, input):focus-visible { outline: 2px solid var(--color-primary); outline-offset: 3px; }
.article-actions__sr { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.article-actions__panel[dir="rtl"] { font-family: var(--font-family-arabic); }
@keyframes share-open { from { opacity: 0; transform: scale(.96) translateY(1rem); } to { opacity: 1; transform: none; } }
@media (max-width: 380px) { .article-actions__panel-content { padding-inline: 2rem; } .article-actions__social-icon { width: 4rem; height: 4rem; } .article-actions__social { font-size: 1.05rem; } .article-actions__socials { gap: .6rem; } }
@media (prefers-reduced-motion: reduce) { .article-actions__panel[open] { animation: none; } .article-actions__social-icon { transition: none; } }
</style>
