<!--
  The ring behind the hero photo: Orb (Vue Bits), in the site's teals, turned down to a
  halo rather than a thing of its own — the photo is what you look at.

  Decoration only (`aria-hidden`), and it never takes the pointer: the Orb listens on the
  window, so the photo keeps its own hover and tooltip while the ring still reaches
  towards the mouse. Client-only and skipped without a GPU (gpu.ts), as the other WebGL
  effects are; it holds still with reduced motion and while an overlay covers the page.
  Only from 768px, where the photo is a circle the ring can sit around (the wrapper's own
  styles in Profile.vue).
-->
<template>
  <div v-if="enabled" class="photo-orb" aria-hidden="true">
    <Orb
      :colors="colors"
      background-color="#000000"
      :size="0.74"
      :glow="1.35"
      :bleed="0.45"
      :wobble="0.8"
      :highlight="0.9"
      :trail="0.9"
      :speed="0.55"
      :hover-intensity="0.55"
      :rotate-on-hover="true"
      :follow-cursor="true"
      :click-pulse="true"
      :opacity="dark ? 0.85 : 0.6"
      :dpr="1.5"
      :paused="still"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Orb from './Orb.vue'
import { hasGpuWebGL } from '../gpu'
import { pageCovered } from '../covered'

/**
 * The theme's two accents, then the deep colour the glow sits in. The light theme takes
 * the darker pair, so the ring reads on a near-white page.
 */
const LIGHT = ['#0d9488', '#14b8a6', '#134e4a']
const DARK = ['#5eead4', '#2dd4bf', '#042f2e']

const enabled = ref(false)
const dark = ref(false)
/**
 * With reduced motion the published component still turns its loop over every frame
 * (it only stops when `paused`), so the site pauses it: it draws its ring once and
 * then rests, as everything else here does.
 */
const reduced = ref(false)
const still = computed(() => pageCovered.value || reduced.value)
const colors = computed(() => (dark.value ? DARK : LIGHT))

let themes: MutationObserver | undefined

onMounted(() => {
  // On the CPU this shader would make the whole page stutter
  if (!window.WebGL2RenderingContext || !hasGpuWebGL()) return
  reduced.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const root = document.documentElement
  const read = () => (dark.value = root.classList.contains('dark'))
  read()
  // The theme is a class on <html> (AppNavigation.vue), so the ring follows the switch
  themes = new MutationObserver(read)
  themes.observe(root, { attributes: true, attributeFilter: ['class'] })
  enabled.value = true
})

onBeforeUnmount(() => themes?.disconnect())
</script>

<style scoped>
/* Behind the photo (which is z-index 1), a little wider than it so the ring reads as a
   halo around it rather than a frame on it */
.photo-orb {
  position: absolute;
  inset: -34%;
  z-index: 0;
  pointer-events: none;
}
@media (max-width: 767px) {
  .photo-orb {
    display: none;
  }
}
</style>
