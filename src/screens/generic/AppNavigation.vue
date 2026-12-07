<template>
  <div class="nav-bar">
    <router-link class="nav-logo" :to="lp('/')" @click="onLogoClick">
      <BrandLogo class="nav-logo-full" />
      <BrandLogo class="nav-logo-mark" variant="mark" />
    </router-link>

    <!-- Secret code revealed via triple-click -->
    <transition name="code-reveal">
      <span v-if="showSecretCode" class="secret-code-badge">{{ secretCode }}</span>
    </transition>

    <!-- Desktop -->
    <div class="nav-desktop">
      <div ref="linkList" class="nav-links">
        <span class="nav-indicator" :style="indicatorStyle" aria-hidden="true"></span>
        <ul class="nav-links-list">
          <li
            v-for="link in links"
            :key="link.to"
            :class="{ 'has-sub': link.children }"
            @pointerenter="link.children && (openSub = link.to)"
            @pointerleave="link.children && (openSub = null)"
            @focusin="link.children && (openSub = link.to)"
            @focusout="onSubBlur($event, link)"
            @keydown.esc="openSub = null"
          >
            <router-link
              :ref="(el) => setLinkRef(link.to, el)"
              :to="lp(link.to)"
              class="nav-link"
              :class="{ 'is-current': isCurrent(link) }"
              :aria-haspopup="link.children ? 'true' : undefined"
              :aria-expanded="link.children ? String(openSub === link.to) : undefined"
            >
              <span class="nav-link-prompt" aria-hidden="true">&gt;</span>
              {{ $t(link.label) }}
              <ChevronDown v-if="link.children" class="nav-link-chevron" aria-hidden="true" />
            </router-link>
            <!-- The two tools, each its own chapter of /tools (its hash picks it) -->
            <ul
              v-if="link.children"
              class="nav-sub"
              :class="{ 'is-open': openSub === link.to }"
              :aria-label="$t(link.label)"
            >
              <li v-for="child in link.children" :key="child.hash">
                <router-link
                  class="nav-sub-link"
                  :to="{ path: lp(link.to), hash: child.hash }"
                  @click="openSub = null"
                >
                  <span class="nav-sub-name">{{ child.name }}</span>
                  <span class="nav-sub-role">{{ $t(child.label) }}</span>
                </router-link>
              </li>
            </ul>
          </li>
        </ul>
      </div>

      <router-link
        :to="lp(DRUPAL_LINK.to)"
        class="nav-icon-btn nav-drupal"
        :class="{ 'is-current': isCurrent(DRUPAL_LINK) }"
        :aria-label="$t(DRUPAL_LINK.label)"
        :title="$t(DRUPAL_LINK.label)"
        :aria-current="isCurrent(DRUPAL_LINK) ? 'page' : undefined"
      >
        <DrupalIcon class="h-[1.15rem] w-[1.15rem]" />
      </router-link>

      <span class="nav-divider" aria-hidden="true"></span>

      <div class="nav-tools">
        <LanguageSwitcher />
        <button
          type="button"
          class="nav-icon-btn"
          :aria-label="isDark ? $t('aria.toggleThemeLight') : $t('aria.toggleThemeDark')"
          @click="toggleTheme"
        >
          <Sun v-if="isDark" class="h-[1.15rem] w-[1.15rem]" />
          <Moon v-else class="h-[1.15rem] w-[1.15rem]" />
        </button>
      </div>
    </div>

    <!-- Mobile -->
    <button
      ref="menuButton"
      type="button"
      class="nav-icon-btn nav-menu-btn"
      aria-controls="mobile-menu"
      :aria-expanded="showMenu"
      :aria-label="$t('aria.toggleNav')"
      @click="openMenu"
    >
      <span class="burger" aria-hidden="true"><span></span><span></span><span></span></span>
    </button>
  </div>

  <!-- Mobile fullscreen menu -->
  <Teleport to="body">
    <transition name="menu">
      <div
        v-if="showMenu"
        id="mobile-menu"
        ref="menuPanel"
        class="mobile-menu"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('aria.mainNav')"
        @keydown.esc="closeMenu"
        @keydown.tab="trapFocus"
      >
        <div class="mobile-top">
          <router-link class="nav-logo" :to="lp('/')" @click="onLogoClick">
            <BrandLogo class="nav-logo-menu" variant="mark" />
          </router-link>
          <button
            type="button"
            class="nav-icon-btn"
            :aria-label="$t('aria.closeNav')"
            @click="closeMenu"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <nav class="mobile-links" :aria-label="$t('aria.mainNav')">
          <p class="mobile-path" aria-hidden="true">~/robbe-saelens <span>$ ls</span></p>
          <template v-for="(link, i) in mobileLinks" :key="link.to">
            <router-link
              :to="lp(link.to)"
              class="mobile-link"
              :class="{ 'is-current': isCurrent(link) }"
              :style="{ '--i': i }"
              :aria-label="link.short ? $t(link.label) : undefined"
              @click="closeMenu"
            >
              <span class="mobile-index" aria-hidden="true">{{
                String(i + 1).padStart(2, '0')
              }}</span>
              <span class="mobile-label">{{ $t(link.short ?? link.label) }}</span>
              <ArrowRight class="mobile-arrow" aria-hidden="true" />
            </router-link>
            <!-- Its own chapters, a step in (the tools) -->
            <router-link
              v-for="child in link.children ?? []"
              :key="child.hash"
              :to="{ path: lp(link.to), hash: child.hash }"
              class="mobile-link mobile-sub"
              :style="{ '--i': i }"
              @click="closeMenu"
            >
              <span class="mobile-index" aria-hidden="true">└</span>
              <span class="mobile-label">{{ child.name }}</span>
              <ArrowRight class="mobile-arrow" aria-hidden="true" />
            </router-link>
          </template>
        </nav>

        <div class="mobile-bottom" :style="{ '--i': mobileLinks.length }">
          <a href="tel:0471958195" class="mobile-contact">
            <Phone class="h-4 w-4" aria-hidden="true" />
            0471 95 81 95
          </a>
          <a href="mailto:robbe.saelens@telenet.be" class="mobile-contact">
            <Mail class="h-4 w-4" aria-hidden="true" />
            robbe.saelens@telenet.be
          </a>
          <div class="mobile-tools">
            <LanguageSwitcher />
            <button
              type="button"
              class="nav-icon-btn"
              :aria-label="isDark ? $t('aria.toggleThemeLight') : $t('aria.toggleThemeDark')"
              @click="toggleTheme"
            >
              <Sun v-if="isDark" class="h-5 w-5" />
              <Moon v-else class="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script lang="ts">
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
  type ComponentPublicInstance,
} from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ChevronDown, Sun, Moon, Phone, Mail, X, ArrowRight } from 'lucide-vue-next'
import { stripLocale, useLocalePath } from '../../localePath'
import LanguageSwitcher from '../../components/LanguageSwitcher.vue'
import BrandLogo from '../../components/BrandLogo.vue'
import DrupalIcon from '../../components/DrupalIcon.vue'
import { useEasterEgg } from '../../composables/useEasterEgg'
import { setCovering } from '../../covered'

/** A page's own parts, under it in the menu: a hash of that page (the tools). */
interface NavChild {
  /** The name as the page writes it (src/tools.ts), not a translated string */
  name: string
  /** What it does, in a few words */
  label: string
  hash: string
}

interface NavLink {
  to: string
  label: string
  /** A shorter label for the mobile menu, where a long one wraps onto two lines. */
  short?: string
  /** Extra paths that count as this section (project detail pages). */
  matches?: (path: string) => boolean
  children?: NavChild[]
}

const LINKS: NavLink[] = [
  { to: '/projects', label: 'nav.projects', matches: (p) => p.endsWith('detail') },
  { to: '/contact', label: 'nav.aboutMe' },
]

/** The Drupal contributions: a link of its own, its logo next to the others. */
const DRUPAL_LINK: NavLink = { to: '/drupal', label: 'nav.drupal', short: 'nav.drupalShort' }

export default {
  components: {
    ChevronDown,
    Sun,
    Moon,
    Phone,
    Mail,
    X,
    ArrowRight,
    LanguageSwitcher,
    BrandLogo,
    DrupalIcon,
  },

  setup() {
    const route = useRoute()
    const { locale } = useI18n({ useScope: 'global' })
    const showMenu = ref(false)
    /** Which desktop link has its submenu open (the tools): its path, or none */
    const openSub = ref<string | null>(null)
    /** Closes it when the focus leaves the whole item, not when it moves inside it */
    const onSubBlur = (event: FocusEvent, link: NavLink) => {
      if (!link.children) return
      const item = event.currentTarget as HTMLElement
      const next = event.relatedTarget
      if (next instanceof Node && item.contains(next)) return
      openSub.value = null
    }
    const { handleLogoClick, secretCode, showSecretCode } = useEasterEgg()

    const links = LINKS
    const mobileLinks: NavLink[] = [{ to: '/', label: 'nav.home' }, ...LINKS, DRUPAL_LINK]

    const { lp } = useLocalePath()
    // Compare without the /nl prefix: /nl/projects is the projects page too.
    const isCurrent = (link: NavLink) => {
      const path = stripLocale(route.path)
      return path === link.to || (link.matches?.(path) ?? false)
    }

    // ── Sliding indicator behind the current desktop link ──
    const linkList = ref<HTMLElement | null>(null)
    const linkEls = new Map<string, HTMLElement>()
    const indicator = ref({ x: 0, w: 0, visible: false })

    const setLinkRef = (to: string, el: Element | ComponentPublicInstance | null) => {
      const node = el && '$el' in el ? (el.$el as HTMLElement) : (el as HTMLElement | null)
      if (node) linkEls.set(to, node)
      else linkEls.delete(to)
    }

    const placeIndicator = () => {
      const current = links.find(isCurrent)
      const list = linkList.value?.querySelector<HTMLElement>('.nav-links-list')
      if (!current || !list || !linkEls.get(current.to)) {
        indicator.value = { ...indicator.value, visible: false }
        return
      }
      // A link's ">" prompt animates its width when the link becomes (or stops being)
      // current, so right after a route change the links are still moving, and the
      // ResizeObserver calls this again every frame. Each call used to move the indicator
      // to where the links were that frame, restarting its transition every time: it
      // chased them and landed late. Place it where the links will end up instead: every
      // call gives the same answer and the indicator slides once.
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0
      let x = linkEls.get(links[0].to)?.offsetLeft ?? 0
      let target = { x: 0, w: 0 }
      for (const link of links) {
        const el = linkEls.get(link.to)
        if (!el) continue
        const prompt = el.querySelector<HTMLElement>('.nav-link-prompt')
        const promptNow = prompt ? prompt.getBoundingClientRect().width : 0
        const promptEnd =
          prompt && isCurrent(link) ? parseFloat(getComputedStyle(prompt).fontSize) * 0.6 : 0
        const w = el.getBoundingClientRect().width - promptNow + promptEnd
        if (link === current) target = { x, w }
        x += w + gap
      }
      const next = {
        x: Math.round(target.x * 2) / 2,
        w: Math.round(target.w * 2) / 2,
        visible: true,
      }
      const prev = indicator.value
      if (prev.visible && prev.x === next.x && prev.w === next.w) return
      indicator.value = next
    }

    const indicatorStyle = computed(() => ({
      transform: `translateX(${indicator.value.x}px)`,
      width: `${indicator.value.w}px`,
      opacity: indicator.value.visible ? 1 : 0,
    }))

    // Labels change width with the language and the current page, so measure again.
    let resizeObserver: ResizeObserver | null = null
    watch(
      () => [route.path, locale.value],
      () => nextTick(placeIndicator),
    )

    // ── Theme (read guarded: setup() also runs during prerendering) ──
    const isBrowser = typeof window !== 'undefined'
    const stored = isBrowser ? localStorage.getItem('theme') : null
    const prefersDark = isBrowser && window.matchMedia('(prefers-color-scheme: dark)').matches
    const theme = ref(stored || (prefersDark ? 'dark' : 'light'))
    const isDark = computed(() => theme.value === 'dark')

    const applyTheme = (nextTheme: 'light' | 'dark') => {
      theme.value = nextTheme
      localStorage.setItem('theme', nextTheme)
      document.documentElement.classList.toggle('dark', nextTheme === 'dark')
      // Browser UI colour follows the page background (see index.html).
      document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
        meta.setAttribute('content', nextTheme === 'dark' ? '#222222' : '#f6f6f6')
      })
    }

    const toggleTheme = () => {
      const nextTheme = theme.value === 'light' ? 'dark' : 'light'
      if (!document.startViewTransition) {
        applyTheme(nextTheme)
        return
      }
      document.startViewTransition(() => applyTheme(nextTheme))
    }

    // ── Mobile menu ──
    const menuButton = ref<HTMLElement | null>(null)
    const menuPanel = ref<HTMLElement | null>(null)

    const openMenu = () => {
      showMenu.value = true
      document.body.style.overflow = 'hidden'
      // Opaque and full-screen: the animated background behind can stop drawing
      setCovering('menu', true)
      nextTick(() => menuPanel.value?.querySelector<HTMLElement>('.mobile-link')?.focus())
    }

    const closeMenu = () => {
      if (!showMenu.value) return
      showMenu.value = false
      document.body.style.overflow = ''
      setCovering('menu', false)
      nextTick(() => menuButton.value?.focus())
    }

    /** Keep Tab inside the open menu. */
    const trapFocus = (e: KeyboardEvent) => {
      const focusable = menuPanel.value?.querySelectorAll<HTMLElement>('a[href], button')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    // Back/forward navigation must not leave the menu open over a new page.
    watch(() => route.path, closeMenu)
    watch([() => route.path, () => route.hash], () => (openSub.value = null))

    const onLogoClick = () => {
      handleLogoClick()
      closeMenu()
    }

    onMounted(() => {
      if (isDark.value) document.documentElement.classList.add('dark')
      placeIndicator()
      // Each link, not just the bar: the ">" prompt animates a link wider when it
      // becomes current, and the indicator has to follow that growth.
      if (typeof ResizeObserver !== 'undefined' && linkList.value) {
        resizeObserver = new ResizeObserver(placeIndicator)
        resizeObserver.observe(linkList.value)
        linkEls.forEach((el) => resizeObserver?.observe(el))
      }
    })

    onBeforeUnmount(() => {
      resizeObserver?.disconnect()
      document.body.style.overflow = ''
      setCovering('menu', false)
    })

    return {
      links,
      mobileLinks,
      openSub,
      onSubBlur,
      DRUPAL_LINK,
      isCurrent,
      lp,
      linkList,
      setLinkRef,
      indicatorStyle,
      showMenu,
      isDark,
      menuButton,
      menuPanel,
      openMenu,
      closeMenu,
      trapFocus,
      toggleTheme,
      onLogoClick,
      secretCode,
      showSecretCode,
    }
  },
}
</script>

<style>
/* ── Bar ── */
.nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  width: 100%;
}

.nav-logo {
  display: inline-flex;
  align-items: center;
  /* Generous hit area without moving the logo. */
  padding: 0.6rem;
  margin: -0.6rem;
  border-radius: 0.6rem;
  outline: none;
  transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}
.nav-logo:focus-visible {
  box-shadow: 0 0 0 2px var(--color-accent);
}
@media (hover: hover) and (pointer: fine) {
  .nav-logo:hover {
    transform: scale(1.04);
  }
}
.nav-logo-full {
  display: none;
  height: 1rem;
}
.nav-logo-mark {
  height: 1.05rem;
}
.nav-logo-menu {
  height: 1.3rem;
}
/* The full name from 768px; between 640 and 768 the mark leaves room for the links. */
@media (min-width: 768px) {
  .nav-logo-full {
    display: block;
  }
  .nav-logo-mark {
    display: none;
  }
}

/* ── Desktop links ── */
.nav-desktop {
  display: none;
  align-items: center;
  gap: 0.9rem;
  margin-left: auto;
}
@media (min-width: 640px) {
  .nav-desktop {
    display: flex;
  }
}

.nav-links {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.15rem;
  padding: 0.3rem;
  border-radius: 9999px;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
}

.nav-links-list {
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 0.15rem;
}

.nav-indicator {
  position: absolute;
  top: 0.3rem;
  bottom: 0.3rem;
  left: 0;
  border-radius: 9999px;
  background: var(--color-accent-soft);
  box-shadow: inset 0 0 0 1px var(--color-border-glow);
  transition:
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.2s ease;
  pointer-events: none;
}

.nav-link {
  position: relative;
  display: inline-flex;
  white-space: nowrap;
  align-items: center;
  gap: 0.35rem;
  min-height: 2.25rem;
  padding: 0 1rem;
  border-radius: 9999px;
  font-family: var(--font-mono);
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text-secondary, #475569);
  outline: none;
  transition: color 0.2s ease;
}
.nav-link.is-current {
  color: var(--color-accent);
}
@media (hover: hover) and (pointer: fine) {
  .nav-link:hover {
    color: var(--color-accent);
  }
}
.nav-link:focus-visible {
  box-shadow: 0 0 0 2px var(--color-accent);
}
.nav-link-prompt {
  width: 0;
  overflow: hidden;
  opacity: 0;
  transition:
    width 0.3s ease,
    opacity 0.3s ease;
}
/* 0.6em: placeIndicator() counts on this width */
.nav-link.is-current .nav-link-prompt {
  width: 0.6em;
  opacity: 1;
}
.nav-drupal.is-current {
  border-color: var(--color-border-glow);
  background: var(--color-accent-soft);
}

/* ── The tools' submenu, under their link ──
   A panel that opens under the link, with a tool a row: its name and what it does. It
   opens under the pointer and whenever something inside it has the focus, and closes on
   Escape, on a pick and when the focus leaves. Its own list, so the sliding indicator
   (which measures the links) never sees it. */
.nav-links-list > li {
  position: relative;
}
.nav-link-chevron {
  width: 0.85rem;
  height: 0.85rem;
  margin-left: -0.1rem;
  opacity: 0.6;
  transition:
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.2s ease;
}
li.has-sub:focus-within .nav-link-chevron,
.nav-link[aria-expanded='true'] .nav-link-chevron {
  opacity: 1;
  transform: rotate(180deg);
}
.nav-sub {
  position: absolute;
  top: calc(100% + 0.65rem);
  /* The pointer crosses the gap between the link and the panel: a bridge over it, so the
     menu stays open on the way down */
  --bridge: 0.75rem;
  left: 50%;
  z-index: 20;
  width: max-content;
  max-width: 17rem;
  padding: 0.3rem;
  border-radius: 1rem;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  box-shadow: 0 18px 40px -20px rgba(0, 0, 0, 0.45);
  opacity: 0;
  visibility: hidden;
  transform: translate(-50%, -0.35rem);
  transition:
    opacity 0.2s ease,
    transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
    visibility 0s linear 0.25s;
}
.nav-sub::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 100%;
  height: var(--bridge);
}
.nav-sub.is-open {
  opacity: 1;
  visibility: visible;
  transform: translate(-50%, 0);
  transition-delay: 0s;
}
.nav-sub-link {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.75rem;
  outline: none;
  transition: background 0.2s ease;
}
.nav-sub-name {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text-primary);
}
.nav-sub-role {
  font-size: 0.75rem;
  line-height: 1.4;
  color: var(--color-text-muted);
}
@media (hover: hover) and (pointer: fine) {
  .nav-sub-link:hover {
    background: var(--color-accent-soft);
  }
  .nav-sub-link:hover .nav-sub-name {
    color: var(--color-accent);
  }
}
.nav-sub-link:active {
  transform: scale(0.97);
}
.nav-sub-link:focus-visible {
  box-shadow: 0 0 0 2px var(--color-accent);
}
/* A tool under its page in the mobile menu: a step in and a size smaller, so the pages
   themselves stay the menu's rhythm */
.mobile-sub {
  padding: 0.65rem 0 0.65rem 1.5rem;
}
.mobile-sub .mobile-index {
  opacity: 0.5;
}
.mobile-sub .mobile-label {
  font-size: 1.15rem;
  white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .nav-sub,
  .nav-link-chevron {
    transition: none;
  }
}

.nav-divider {
  width: 1px;
  height: 1.4rem;
  background: var(--color-border-glow);
  opacity: 0.6;
}

.nav-tools {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

/* ── Icon buttons (theme, menu, close) ── */
.nav-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  border-radius: 9999px;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-accent);
  outline: none;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    transform 0.12s ease-out;
}
@media (hover: hover) and (pointer: fine) {
  .nav-icon-btn:hover {
    border-color: var(--color-border-glow);
    background: var(--color-surface-hover);
  }
}
/* Touch: 44px targets (menu, close, theme) */
@media (pointer: coarse) {
  .nav-icon-btn {
    width: 2.75rem;
    height: 2.75rem;
  }
}
.nav-icon-btn:active {
  transform: scale(0.97);
}
.nav-icon-btn:focus-visible {
  box-shadow: 0 0 0 2px var(--color-accent);
}

.nav-menu-btn {
  margin-left: auto;
}
@media (min-width: 640px) {
  .nav-menu-btn {
    display: none;
  }
}

.burger {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 1.1rem;
}
.burger span {
  height: 2px;
  border-radius: 2px;
  background: currentColor;
}
.burger span:nth-child(2) {
  width: 70%;
  margin-left: auto;
}

/* ── Mobile menu ── */
.mobile-menu {
  position: fixed;
  inset: 0;
  z-index: 5000;
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
  background: #f6f6f6;
  overflow-y: auto;
}
.dark .mobile-menu {
  background: #222222;
}

.mobile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.mobile-links {
  display: flex;
  flex-direction: column;
  margin: auto 0;
  padding: 2rem 0;
}

.mobile-path {
  margin-bottom: 1.25rem;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--color-text-muted, #64748b);
}
.mobile-path span {
  color: var(--color-accent);
}

.mobile-link {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  padding: 0.9rem 0;
  border-bottom: 1px solid var(--color-border);
  font-family: var(--font-mono);
  color: var(--color-text-primary);
  outline: none;
}
.mobile-link:first-of-type {
  border-top: 1px solid var(--color-border);
}
.mobile-link:focus-visible .mobile-label {
  text-decoration: underline;
  text-underline-offset: 6px;
}
.mobile-index {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-accent);
  opacity: 0.7;
}
.mobile-label {
  font-size: 2rem;
  font-weight: 700;
  line-height: 1.1;
}
.mobile-arrow {
  width: 1.4rem;
  height: 1.4rem;
  margin-left: auto;
  align-self: center;
  color: var(--color-accent);
  opacity: 0;
  transform: translateX(-6px);
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}
.mobile-link.is-current {
  color: var(--color-accent);
}
.mobile-link.is-current .mobile-arrow,
.mobile-link:active .mobile-arrow {
  opacity: 1;
  transform: none;
}

.mobile-bottom {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--color-border);
}
.mobile-contact {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 2.25rem;
  font-family: var(--font-mono);
  font-size: 0.9rem;
  color: var(--color-text-secondary, #475569);
}
.mobile-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 0.5rem;
}

/* Menu open/close: panel fades, links and footer rise in one after another. */
.menu-enter-active,
.menu-leave-active {
  transition: opacity 0.3s ease;
}
.menu-enter-from,
.menu-leave-to {
  opacity: 0;
}
.menu-enter-active .mobile-link,
.menu-enter-active .mobile-bottom {
  transition:
    opacity 0.3s ease,
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: calc(var(--i, 0) * 40ms + 60ms);
}
.menu-enter-from .mobile-link,
.menu-enter-from .mobile-bottom {
  opacity: 0;
  transform: translateY(16px);
}

@media (prefers-reduced-motion: reduce) {
  .nav-indicator,
  .nav-link-prompt,
  .menu-enter-active,
  .menu-leave-active,
  .menu-enter-active .mobile-link,
  .menu-enter-active .mobile-bottom {
    transition: none;
  }
}

/* ── Theme toggle view transition ── */
::view-transition-old(root),
::view-transition-new(root) {
  animation-duration: 0.3s;
}
::view-transition-old(root) {
  animation-name: fade-out;
}
::view-transition-new(root) {
  animation-name: fade-in;
}
@keyframes fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

/* ── Secret code badge (easter egg) ── */
.secret-code-badge {
  display: inline-flex;
  align-items: center;
  margin-left: 0.75rem;
  padding: 0.2rem 0.6rem;
  font-family: var(--font-mono, 'SF Mono', monospace);
  font-size: 1rem;
  font-weight: 700;
  color: #14b8a6;
  background: rgba(20, 184, 166, 0.1);
  border: 1px solid rgba(20, 184, 166, 0.35);
  border-radius: 0.375rem;
  letter-spacing: 0.2em;
  animation: code-pulse 0.6s ease-in-out 2;
}
@keyframes code-pulse {
  0%,
  100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(20, 184, 166, 0.3);
  }
  50% {
    transform: scale(1.1);
    box-shadow: 0 0 12px 2px rgba(20, 184, 166, 0.4);
  }
}
.code-reveal-enter-active {
  transition:
    opacity 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}
.code-reveal-leave-active {
  transition:
    opacity 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.code-reveal-enter-from {
  opacity: 0;
  transform: translateY(-8px) scale(0.95);
}
.code-reveal-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
