<!--
  The projects page's slider: the slides, and the dots and arrows that move between them.
  A page with more than one group gives each its own heading (`heading`).

  A slide is a screenshot on a screen in 3D (ScreenSlab3D.vue), its name, tagline and
  status under it, and a link to its page when it has one. The track scrolls sideways and
  snaps; a click on a slide beside the current one brings it to the middle instead of
  opening it, the arrow keys page through at once, and a wheel or a drag moves one slide
  at a time. With a mouse the current screen turns a little towards the pointer.
-->
<template>
  <div class="car" :class="{ 'is-quick': quick }" @wheel.passive="onWheel">
    <header class="car-head">
      <!-- A group of its own says which (the page shows only one at the moment, under the
           page's own title, so it has no heading) -->
      <h2 v-if="heading" class="hero-in car-group" style="--i: 1">
        <span class="terminal-prompt" aria-hidden="true">&gt;</span>
        {{ label }}
      </h2>
      <span v-else></span>

      <div class="hero-in car-nav" style="--i: 1">
        <span class="car-count" aria-hidden="true">
          <Transition name="count" mode="out-in">
            <span :key="current" class="car-count-now">{{ pad(current + 1) }}</span>
          </Transition>
          <span class="car-count-total">/{{ pad(items.length) }}</span>
        </span>
        <button
          type="button"
          class="car-btn"
          :aria-label="$t('projects.prev')"
          :disabled="current === 0"
          @click="go(current - 1)"
        >
          <ArrowLeft :size="20" />
        </button>
        <button
          type="button"
          class="car-btn"
          :aria-label="$t('projects.next')"
          :disabled="current === items.length - 1"
          @click="go(current + 1)"
        >
          <ArrowRight :size="20" />
        </button>
      </div>
    </header>

    <ul
      ref="track"
      class="hero-in car-track"
      style="--i: 2"
      :class="{ 'is-dragging': dragging }"
      tabindex="0"
      :aria-label="label"
      @scroll.passive="onScroll"
      @pointerdown="dragStart"
      @keydown.left.prevent="goByKey(-1)"
      @keydown.right.prevent="goByKey(1)"
    >
      <li
        v-for="(project, index) in items"
        :key="project.id"
        class="car-slide"
        :class="{
          'is-current': index === current,
          'is-before': index < current,
          'is-after': index > current,
          'is-soon': project.status === 'soon',
        }"
        @click.capture="onCardClick($event, index)"
      >
        <!-- One tab stop: only the current slide's link; the arrow keys change slides -->
        <component
          :is="project.route ? 'router-link' : 'div'"
          :to="project.route ? { name: $ln(project.route) } : undefined"
          :tabindex="project.route && index !== current ? -1 : undefined"
          class="car-card"
          draggable="false"
        >
          <!-- The real screenshot on a screen of its own, in 3D. It stands up and turns
               to face you when its slide becomes the current one, and follows the mouse. -->
          <div class="car-stage" @pointermove="tilt($event, index)" @pointerleave="untilt">
            <ScreenSlab3D
              v-if="project.screenshot"
              :src="project.screenshot"
              :alt="$t('projects.mockupAlt', { name: project.name })"
              :active="index === current"
              :loading="eager && index < 2 ? 'eager' : 'lazy'"
              :fetchpriority="eager && index === 0 ? 'high' : undefined"
            />
            <div v-else class="car-soon" aria-hidden="true">+</div>
          </div>

          <div class="car-caption">
            <div class="car-caption-text">
              <h2 class="car-name">
                <span class="terminal-prompt">&gt;</span>
                {{ project.status === 'soon' ? $t('projects.comingSoon') : project.name }}
              </h2>
              <p class="car-tagline">
                <span class="opacity-50">#</span>
                {{ project.tagline ?? $t(`projects.items.${project.id}.tagline`) }}
              </p>
            </div>
            <div class="car-meta">
              <span class="tag-pill car-status" :class="`is-${project.status}`">
                <span
                  v-if="project.status === 'live' || project.status === 'private'"
                  class="dot"
                ></span>
                {{ $t(project.statusLabel ?? STATUS_KEYS[project.status]) }}
              </span>
              <span v-if="project.route" class="car-cta" aria-hidden="true">
                {{ $t('projects.viewCase') }}
                <ArrowUpRight :size="16" :stroke-width="2.25" />
              </span>
            </div>
          </div>
        </component>
      </li>
    </ul>

    <div class="hero-in car-dots" style="--i: 3">
      <button
        v-for="(project, index) in items"
        :key="project.id"
        type="button"
        class="car-dot"
        :class="{ 'is-current': index === current }"
        :aria-label="project.status === 'soon' ? $t('projects.comingSoon') : project.name"
        :aria-current="index === current ? 'true' : undefined"
        @click="go(index)"
      >
        <span></span>
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-vue-next'
import type { PropType } from 'vue'
import ScreenSlab3D from './ScreenSlab3D.vue'
import type { Slide } from '../projects'

const STATUS_KEYS: Record<Slide['status'], string> = {
  live: 'projects.live',
  private: 'projects.private',
  rebranding: 'projects.rebranding',
  soon: 'projects.inProgress',
}

export default {
  name: 'ProjectCarousel',
  components: { ArrowLeft, ArrowRight, ArrowUpRight, ScreenSlab3D },

  props: {
    /** The slides, in the order they are shown */
    items: { type: Array as PropType<Slide[]>, required: true },
    /** The group's name, as its heading and the track's label */
    label: { type: String, required: true },
    /** The first carousel on the page: its first screenshot is the largest paint */
    eager: { type: Boolean, default: false },
    /** Shows `label` as a heading above it, for a page with more than one */
    heading: { type: Boolean, default: false },
  },

  data() {
    return {
      STATUS_KEYS,
      current: 0,
      dragging: false,
      moved: false,
      startX: 0,
      startLeft: 0,
      wheelLocked: false,
      wheelTimer: 0,
      /** The slide go() is scrolling to, until it gets there. */
      goingTo: null as number | null,
      goingTimer: 0,
      canTilt: false,
      tiltEl: null as HTMLElement | null,
      tiltNow: { x: 0, y: 0 },
      tiltTarget: { x: 0, y: 0 },
      tiltFrame: 0,
      /** Paging with the arrow keys: the moves are quick (.is-quick), see goByKey(). */
      quick: false,
      quickTimer: 0,
    }
  },

  mounted() {
    this.canTilt = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    ).matches
  },

  beforeUnmount() {
    window.removeEventListener('pointermove', this.dragMove)
    window.removeEventListener('pointerup', this.dragEnd)
    clearTimeout(this.wheelTimer)
    clearTimeout(this.goingTimer)
    clearTimeout(this.quickTimer)
    cancelAnimationFrame(this.tiltFrame)
  },

  methods: {
    pad(n: number) {
      return String(n).padStart(2, '0')
    },
    track(): HTMLElement {
      return this.$refs.track as HTMLElement
    },
    /**
     * Where the track scrolls to for a slide: the slide in the middle, as far as the
     * track can scroll. When slides are narrow (short screens), the first ones can't
     * reach the middle and share the start position.
     */
    scrollTarget(i: number) {
      const t = this.track()
      const slide = t.children[i] as HTMLElement
      const max = t.scrollWidth - t.clientWidth
      return Math.max(0, Math.min(max, slide.offsetLeft - (t.clientWidth - slide.offsetWidth) / 2))
    },
    /**
     * The arrow keys page through the slides at once: no smooth scroll, and the same
     * moves in a quarter of a second instead of the slow turn and lid a click, swipe or
     * wheel gets (.is-quick). Keyboard paging is repeated quickly, and shouldn't wait.
     */
    goByKey(delta: number) {
      this.quick = true
      clearTimeout(this.quickTimer)
      // Transitions keep the timing they started with: dropping the class later is safe
      this.quickTimer = window.setTimeout(() => (this.quick = false), 400)
      this.go(this.current + delta, true)
    },
    go(index: number, instant = false) {
      const i = Math.max(0, Math.min(this.items.length - 1, index))
      this.resetTilt()
      if (!instant && this.quick) {
        clearTimeout(this.quickTimer)
        this.quick = false
      }
      const reduced = instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // Current right away; scroll events on the way there don't change it.
      this.current = i
      this.goingTo = i
      clearTimeout(this.goingTimer)
      this.goingTimer = window.setTimeout(() => (this.goingTo = null), 1200)
      this.track().scrollTo({ left: this.scrollTarget(i), behavior: reduced ? 'auto' : 'smooth' })
      // Focus on a card follows the slide the arrow keys moved to (the old one leaves the tab order)
      const focused = document.activeElement
      if (
        focused instanceof HTMLElement &&
        focused.classList.contains('car-card') &&
        this.track().contains(focused)
      ) {
        this.$nextTick(() =>
          this.track()
            .children[i]?.querySelector<HTMLElement>('a.car-card')
            ?.focus({ preventScroll: true }),
        )
      }
    },
    /**
     * After a swipe or drag: the slide whose scroll position is closest is the current
     * one. Slides that share a position (see scrollTarget) keep the one picked.
     */
    onScroll() {
      const left = this.track().scrollLeft
      if (this.goingTo !== null) {
        if (Math.abs(left - this.scrollTarget(this.goingTo)) < 2) this.goingTo = null
        return
      }
      const dist = this.items.map((_, i) => Math.abs(this.scrollTarget(i) - left))
      const min = Math.min(...dist)
      const closest = dist.flatMap((d, i) => (d - min < 1 ? [i] : []))
      this.current = closest.includes(this.current) ? this.current : closest[0]
    },
    /**
     * The current slide's screen turns towards the mouse (not with reduced motion).
     * The pointer sets a target; ease() moves towards it a little every frame.
     */
    tilt(event: PointerEvent, index: number) {
      if (index !== this.current || event.pointerType !== 'mouse' || this.dragging || !this.canTilt)
        return
      const el = event.currentTarget as HTMLElement
      const r = el.getBoundingClientRect()
      const x = (event.clientX - r.left) / r.width - 0.5
      const y = (event.clientY - r.top) / r.height - 0.5
      if (this.tiltEl !== el) this.resetTilt()
      this.tiltEl = el
      // Gentle: about 4° up and down, 9° left and right, from the middle of the stage
      this.tiltTarget = { x: -y * 8, y: x * 18 }
      el.classList.add('is-tilted')
      this.ease()
    },
    untilt() {
      this.tiltTarget = { x: 0, y: 0 }
      this.ease()
    },
    ease() {
      if (this.tiltFrame) return
      const step = () => {
        const el = this.tiltEl
        if (!el) return (this.tiltFrame = 0)
        const now = this.tiltNow
        // A slower follow than the pointer: it glides after it instead of snapping
        now.x += (this.tiltTarget.x - now.x) * 0.05
        now.y += (this.tiltTarget.y - now.y) * 0.05
        el.style.setProperty('--tx', `${now.x.toFixed(3)}deg`)
        el.style.setProperty('--ty', `${now.y.toFixed(3)}deg`)
        const settled =
          Math.abs(this.tiltTarget.x - now.x) < 0.02 && Math.abs(this.tiltTarget.y - now.y) < 0.02
        if (settled && this.tiltTarget.x === 0 && this.tiltTarget.y === 0) return this.resetTilt()
        this.tiltFrame = settled ? 0 : requestAnimationFrame(step)
      }
      this.tiltFrame = requestAnimationFrame(step)
    },
    /** Back to rest: no tilt, the sway carries on. */
    resetTilt() {
      cancelAnimationFrame(this.tiltFrame)
      this.tiltFrame = 0
      const el = this.tiltEl
      if (el) {
        el.classList.remove('is-tilted')
        el.style.removeProperty('--tx')
        el.style.removeProperty('--ty')
      }
      this.tiltEl = null
      this.tiltNow = { x: 0, y: 0 }
      this.tiltTarget = { x: 0, y: 0 }
    },
    /** The page doesn't scroll vertically, so a vertical wheel gesture steps one slide. */
    onWheel(event: WheelEvent) {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || Math.abs(event.deltaY) < 8) return
      if (!window.matchMedia('(min-height: 560px)').matches) return
      // Trackpads keep firing during inertia; unlock only once the gesture goes quiet.
      clearTimeout(this.wheelTimer)
      this.wheelTimer = window.setTimeout(() => (this.wheelLocked = false), 220)
      if (this.wheelLocked) return
      this.wheelLocked = true
      this.go(this.current + Math.sign(event.deltaY))
    },
    /** Mouse drag to scroll; touch already scrolls natively. */
    dragStart(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || event.button !== 0) return
      this.dragging = true
      this.moved = false
      this.goingTo = null
      this.startX = event.clientX
      this.startLeft = this.track().scrollLeft
      window.addEventListener('pointermove', this.dragMove)
      window.addEventListener('pointerup', this.dragEnd)
    },
    dragMove(event: PointerEvent) {
      const dx = event.clientX - this.startX
      if (Math.abs(dx) > 5) this.moved = true
      this.track().scrollLeft = this.startLeft - dx
    },
    dragEnd() {
      this.dragging = false
      window.removeEventListener('pointermove', this.dragMove)
      window.removeEventListener('pointerup', this.dragEnd)
      if (this.moved) this.go(this.current)
    },
    /**
     * A drag isn't a click, and clicking a peeking slide brings it to the middle
     * instead of opening it. Runs while the click is on its way down to the link
     * (capture), so it stops the link before the router acts on it.
     */
    onCardClick(event: MouseEvent, index: number) {
      if (this.moved) {
        event.preventDefault()
        this.moved = false
      } else if (index !== this.current && event.detail > 0) {
        event.preventDefault()
        this.go(index)
      }
    },
  },
}
</script>

<style scoped>
/* The group's heading, where the page's title used to be */
.car-group {
  font-family: var(--font-mono);
  font-size: clamp(1.1rem, 0.95rem + 0.6vw, 1.5rem);
  font-weight: 700;
  color: var(--color-text-primary);
}
.car-group .terminal-prompt {
  margin-right: 0.35rem;
}

/* Fills the space between header and footer; the slides take whatever height is left. */
.car {
  /* Same content width as the home and contact pages (max-w-screen-2xl + px-6). */
  --gutter: max(1.5rem, calc((100% - 1536px) / 2 + 1.5rem));
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  width: 100%;
}

.car-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  padding: clamp(1rem, 3.5vh, 2.25rem) var(--gutter) clamp(0.25rem, 1.5vh, 0.75rem);
}

.car-nav {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-mono);
}
.car-count {
  display: inline-flex;
  align-items: baseline;
  margin-right: 0.75rem;
  font-variant-numeric: tabular-nums;
}
.car-count-now {
  display: inline-block;
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--color-accent);
}
.car-count-total {
  font-size: 1rem;
  color: var(--color-text-muted);
}
.count-enter-active,
.count-leave-active {
  transition:
    transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.25s ease;
}
.count-enter-from {
  opacity: 0;
  transform: translateY(0.6em);
}
.count-leave-to {
  opacity: 0;
  transform: translateY(-0.6em);
}
/* Keycap buttons, like the terminal FAB and windows elsewhere on the site. */
.car-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.5rem;
  border: 1px solid var(--color-border-glow);
  border-bottom-width: 3px;
  color: var(--color-accent);
  background: var(--color-surface);
  transition:
    background 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.1s ease,
    opacity 0.2s ease;
}
@media (hover: hover) and (pointer: fine) {
  .car-btn:hover:not(:disabled) {
    background: var(--color-accent-soft);
    box-shadow: 0 0 16px var(--color-border-glow);
  }
}
.car-btn:active:not(:disabled) {
  transform: translateY(2px);
  border-bottom-width: 1px;
}
.car-btn:disabled {
  opacity: 0.35;
}

/* Size container: slides are sized from the track's own height (cqh) and width (cqw). */
.car-track {
  container-type: size;
  display: flex;
  flex: 1;
  gap: clamp(1rem, 2.2vw, 2rem);
  min-height: 18rem;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  /* Vertical padding leaves room for the slide shadow, which the scroller would clip,
     and above for the screen, which stands a little past its stage. */
  padding: clamp(1.5rem, 3vh, 1.75rem) var(--gutter) clamp(2rem, 6vh, 3.5rem);
  scroll-padding: 0 var(--gutter);
  outline: none;
  cursor: grab;
}
/* Too short for one screen (fit is off): a fixed height. Flexed, in a page of no fixed
   height, its container height reads as 0 and the slides (sized in cqh) collapse. */
@media (max-height: 559px) {
  .car-track {
    flex: none;
    height: 18rem;
  }
}
.car-track::-webkit-scrollbar {
  display: none;
}
.car-track.is-dragging {
  scroll-snap-type: none;
  cursor: grabbing;
}
/* The ring sits on the current card: when the track has focus (arrow keys) and when
   the card's own link has it (Tab, Enter opens it). */
.car-track:focus-visible .car-slide.is-current .car-card,
.car-card:focus-visible {
  outline: 3px solid var(--color-accent);
  outline-offset: 4px;
  border-radius: 1rem;
}

/* Slide width follows the track height (minus the caption), capped by the track width. */
.car-slide {
  flex: 0 0 min(84cqw, calc((100cqh - 6.5rem) * 1.6));
  min-width: 0;
  scroll-snap-align: center;
  opacity: 0.5;
  transform: scale(0.9);
  transition:
    transform 0.9s cubic-bezier(0.25, 1, 0.5, 1),
    opacity 0.8s ease;
  /* The screen's pose (ScreenSlab3D.vue): turned towards the current one. It only turns
     sideways, as Robbe asked: `--tip`, which used to lay it back, stays at 0. */
  --rx: -10deg;
}
.car-slide.is-before {
  --ry: 42deg;
}
.car-slide.is-after {
  --ry: -42deg;
}
/* The current one: facing you at three quarters, every other one from the other side */
.car-slide.is-current {
  opacity: 1;
  transform: none;
  --rx: -12deg;
  --ry: -22deg;
}
.car-slide.is-current:nth-child(even) {
  --ry: 22deg;
}

.car-card {
  display: flex;
  flex-direction: column;
  gap: clamp(0.75rem, 2vh, 1.25rem);
  height: 100%;
  user-select: none;
  outline: none;
}

/* Stage: the screen's room, a size container it scales itself to. While the mouse
   is over it, the sway pauses and tilt() turns the screen. */
.car-stage {
  container-type: size;
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
  border-radius: 1.25rem;
}
.car-stage.is-tilted {
  --sway: paused;
}
@media (hover: hover) {
  .car-slide.is-current .car-card:hover .car-cta {
    background: var(--color-accent-soft);
    box-shadow: 0 0 16px var(--color-border-glow);
  }
}

.car-soon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 5rem;
  height: 5rem;
  border-radius: 1rem;
  border: 2px dashed var(--color-border-glow);
  font-family: var(--font-mono);
  font-size: 2.5rem;
  color: var(--color-accent);
  background: var(--color-surface);
}
.car-slide.is-soon .car-stage {
  align-items: center;
  justify-content: center;
  border: 2px dashed var(--color-border-glow);
  box-shadow: none;
}

/* Caption under the stage, in the terminal type; it rises in when the slide becomes current.
   The status and the button sit beside the text, or under it on a slide too narrow
   to leave the text 16rem (short screens). */
.car-caption {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}
.car-caption > * {
  opacity: 0;
  transform: translateY(10px);
  transition:
    opacity 0.5s ease,
    transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.car-slide.is-current .car-caption > * {
  opacity: 1;
  transform: none;
}
.car-slide.is-current .car-caption > :nth-child(1) {
  transition-delay: 0.12s;
}
.car-slide.is-current .car-caption > :nth-child(2) {
  transition-delay: 0.22s;
}
/* Takes the room the status and the button leave, but not less than 16rem: below that
   they wrap under it, instead of squeezing the tagline into a narrow column */
.car-caption-text {
  flex: 1 1 16rem;
  min-width: 0;
}
.car-name {
  display: flex;
  text-wrap: balance;
  overflow-wrap: anywhere;
  align-items: baseline;
  gap: 0.6rem;
  font-family: var(--font-mono);
  font-size: clamp(1.2rem, 2vw, 1.65rem);
  font-weight: 700;
  line-height: 1.2;
  color: var(--color-text-primary);
}
.car-tagline {
  margin-top: 0.3rem;
  font-family: var(--font-mono);
  font-size: clamp(0.78rem, 1vw, 0.9rem);
  color: var(--color-text-secondary);
}
.car-meta {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.75rem;
}
.car-status {
  gap: 0.4rem;
}
.car-status.is-rebranding,
.car-status.is-soon {
  color: var(--color-text-muted);
}
/* Keycap, like the arrow buttons. */
.car-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.85rem;
  border-radius: 0.5rem;
  border: 1px solid var(--color-border-glow);
  border-bottom-width: 3px;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-accent);
  background: var(--color-surface);
  white-space: nowrap;
  transition:
    background 0.2s ease,
    box-shadow 0.2s ease;
}

.dot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 9999px;
  background: currentColor;
  animation: pulse 1.8s ease-in-out infinite;
}
@keyframes pulse {
  50% {
    opacity: 0.35;
  }
}

/* Page dots double as the progress indicator; they sit in the track's bottom padding. */
/* Each dot is a 24px target (44px tall on touch screens); the row starts half a target
   early so the first dot lines up with the content. */
.car-dots {
  display: flex;
  margin-top: calc(-1 * clamp(1.25rem, 4vh, 2.25rem));
  padding: 0 var(--gutter) clamp(0.5rem, 2vh, 1.25rem) calc(var(--gutter) - 0.5rem);
}
.car-dot {
  padding: 0.5rem;
}
@media (pointer: coarse) {
  .car-dots {
    margin-top: calc(-1 * clamp(1.25rem, 4vh, 2.25rem) - 0.625rem);
  }
  .car-dot {
    padding: 1.125rem 0.5rem;
  }
}
.car-dot span {
  display: block;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--color-border-glow);
  transition:
    width 0.4s cubic-bezier(0.22, 1, 0.36, 1),
    background 0.3s ease;
}
@media (hover: hover) and (pointer: fine) {
  .car-dot:hover span {
    background: var(--color-accent);
  }
}
.car-dot:active span {
  background: var(--color-accent);
}
.car-dot.is-current span {
  width: 2rem;
  background: var(--color-accent);
}

@media (max-width: 639px) {
  .car-nav,
  .car-comment,
  .car-cta {
    display: none;
  }
  .car-slide {
    flex-basis: 84cqw;
  }
  /* A 5:4 stage with its caption right under the title, instead of one as tall as the
     screen; the room left over goes below, above the page dots */
  .car-card {
    justify-content: flex-start;
  }
  .car-stage {
    flex: 0 1 auto;
    aspect-ratio: 5 / 4;
  }
  .car-caption {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }
  .car-caption-text {
    flex: none; /* a column here: a 16rem basis would be a height */
  }
}

/* Paging with the arrow keys (goByKey): the same moves, in a quarter of a second */
.car.is-quick .car-slide {
  transition-duration: 0.25s, 0.25s;
}
.car.is-quick .car-slide .car-caption > * {
  transition-duration: 0.2s;
  transition-delay: 0s;
}
.car.is-quick :deep(.sc-pose),
.car.is-quick :deep(.sc-slab) {
  transition-duration: 0.25s;
  transition-delay: 0s;
}
.car.is-quick .car-dot span {
  transition-duration: 0.2s;
}
.car.is-quick .count-enter-active,
.car.is-quick .count-leave-active {
  transition-duration: 0.1s;
}

@media (prefers-reduced-motion: reduce) {
  .dot {
    animation: none;
  }
  .car-slide,
  .car-caption > *,
  .car-dot span {
    transition: none;
  }
}
</style>
