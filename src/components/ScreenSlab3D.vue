<template>
  <!-- A screen on its own, built from CSS 3D planes: a 16:10 panel with real thickness,
       floating over its shadow, with a real screenshot on it. No stand, no keyboard.
       The parent poses it with inherited custom properties:
         --ry, --rx   turn and tilt of the whole panel
         --tip        how far it lies back: 0 faces you, -80deg is flat on its back. The
                      project slides leave it at 0: they only turn sideways.
         --spin       an extra turn of its own, before the page's intro has played
         --tx, --ty   extra tilt (the mouse), on its own layer so it adds to the pose
       `active` adds a slow idle sway. -->
  <div class="sc-scene" :class="{ 'is-active': active }">
    <div class="sc-pose">
      <div class="sc-sway">
        <div class="sc-tilt">
          <div class="sc-slab">
            <div class="sc-shadow" aria-hidden="true"></div>
            <div class="sc-back" aria-hidden="true"></div>
            <!-- The thickness: layers behind the face, so the edge follows its
                 rounded corners -->
            <div
              v-for="i in EDGE_LAYERS"
              :key="`edge-${i}`"
              class="sc-edge"
              :style="{ '--i': i }"
              aria-hidden="true"
            ></div>
            <div class="sc-front">
              <div class="sc-screen">
                <ShotPicture
                  class="sc-shot"
                  :src="src"
                  :alt="alt"
                  width="1600"
                  height="1000"
                  :sizes="SIZES"
                  draggable="false"
                  :loading="loading"
                  :fetchpriority="fetchpriority"
                />
              </div>
              <span class="sc-glare" aria-hidden="true"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ShotPicture from './ShotPicture.vue'

/** Layers that make up the panel's thickness (0.6em) */
const EDGE_LAYERS = 5

/**
 * How wide the screen is, a little over: it follows the carousel's container (about
 * 220px on a phone, 460px on a tablet, 410px at 1440 × 900, 550px at 1920 × 1080),
 * which `sizes` can't name, so this is in viewport widths.
 */
const SIZES = '(min-width: 1024px) 34vw, 60vw'

defineProps<{
  /** A 16:10 screenshot (public/<project>-home.jpg), shown with its AVIF and WebP copies */
  src: string
  alt: string
  active?: boolean
  loading?: 'eager' | 'lazy'
  fetchpriority?: 'high' | 'low' | 'auto'
}>()
</script>

<style scoped>
/*
 * Sizes are in em, and the scene's font size fits the panel in its container (a size
 * container): the panel is 36 x 22.5 em, plus the sway (0.6em) and the shadow under it.
 * It is centred in its stage and turns about its own middle.
 */
.sc-scene {
  position: absolute;
  inset: 0;
  font-size: min(100cqw / 37, 100cqh / 27.5);
  perspective: 200em;
  perspective-origin: 50% 45%;
  pointer-events: none;
}
.sc-pose,
.sc-sway,
.sc-tilt,
.sc-slab {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
}
.sc-pose {
  transform: rotateX(var(--rx, -12deg)) rotateY(var(--ry, -22deg));
  transition: transform 1.3s cubic-bezier(0.25, 1, 0.5, 1);
}
/* Eased frame by frame by the parent (Projects.vue), so no transition here */
.sc-tilt {
  transform: rotateX(var(--tx, 0deg)) rotateY(var(--ty, 0deg));
}
.is-active .sc-sway {
  animation: sc-sway 10s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
  animation-play-state: var(--sway, running);
}
@keyframes sc-sway {
  from {
    transform: rotateY(-3deg) translateY(0);
  }
  to {
    transform: rotateY(3deg) translateY(-0.45em);
  }
}
/* How far it lies back, about its bottom edge, and the turn it comes in with */
.sc-slab {
  transform-origin: 50% calc(50% + 11.25em);
  transform: rotateX(var(--tip, 0deg)) rotateY(var(--spin, 0deg));
  transition: transform 1.4s cubic-bezier(0.25, 1, 0.5, 1) 0.12s;
}
.sc-slab > * {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 36em;
  height: 22.5em;
  margin: -11.25em 0 0 -18em;
  border-radius: 1em;
}

/* ── The face: a thin dark bezel around the screenshot ── */
.sc-front {
  backface-visibility: hidden;
  padding: 0.5em;
  background: #0c0d0f;
  /* The panel's edge, drawn in the same plane as the screen, so it stays one clean
     line at any angle */
  box-shadow:
    inset 0 0 0 0.1em #2a2c30,
    0 0 0 0.08em rgba(167, 170, 174, 0.9);
}
.sc-screen {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 0.6em;
  background: #000;
}
/* :deep() because the <img> is inside ShotPicture */
.sc-screen :deep(.sc-shot) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
}
.sc-glare {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(
    118deg,
    rgba(255, 255, 255, 0.14) 0%,
    rgba(255, 255, 255, 0.05) 34%,
    rgba(255, 255, 255, 0) 35%
  );
  pointer-events: none;
}

/* ── The back, and the thickness between it and the face ── */
.sc-back {
  backface-visibility: hidden;
  transform: rotateY(180deg) translateZ(0.6em);
  background:
    radial-gradient(90% 70% at 70% 20%, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0) 60%),
    linear-gradient(200deg, #e6e8ea, #c4c6c9 55%, #b2b4b8);
}
/* Between the face and the back, a hair smaller so the face keeps its edge */
.sc-edge {
  transform: translateZ(calc(var(--i) * -0.12em)) scale(0.997);
  background: hsl(220 3% calc(80% - var(--i) * 2%));
}

/* It floats: the shadow lies flat under it, and is only as strong as a shadow cast
   from that height would be */
.sc-shadow {
  width: 40em;
  height: 26em;
  margin: -13em 0 0 -20em;
  transform: rotateX(90deg) translateZ(-13.5em) translateY(-2em);
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    rgba(0, 0, 0, 0.3),
    rgba(0, 0, 0, 0.1) 55%,
    transparent
  );
  filter: blur(0.7em);
}

@media (prefers-reduced-motion: reduce) {
  .sc-pose,
  .sc-tilt,
  .sc-slab {
    transition: none;
  }
  .is-active .sc-sway {
    animation: none;
  }
}
</style>

<style>
/* Turned away until the page's intro has played (html.intro-done, styles.css), then it
   swings round to its place — sideways, like every other move the slides make. Without
   JavaScript there is no intro: it faces you from the start. Not scoped: a scoped rule
   can't start from <html>. */
html.js:not(.intro-done) .sc-scene {
  --spin: -70deg;
}
</style>
