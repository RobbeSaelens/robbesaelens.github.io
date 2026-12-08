<!--
  The projects page: one screen, with every project that has a page of its own as a slide
  of the carousel (ProjectCarousel.vue), the one in the works at the end.

  The projects come from src/projects.ts, which the project pages' "next project" follows
  too; their taglines live under projects.items.<id> in the locale files.
-->
<template>
  <div class="projects-page">
    <header class="projects-head">
      <h1 class="hero-in terminal-title text-2xl font-bold sm:text-3xl lg:text-5xl" style="--i: 0">
        <span class="terminal-prompt">&gt;</span>
        <span class="terminal-text">{{ $t('nav.projects').toLowerCase() }}</span>
        <span class="terminal-cursor" aria-hidden="true"></span>
      </h1>
      <p
        class="hero-in terminal-subtitle projects-intro text-sm tracking-wide md:text-base"
        style="--i: 1"
      >
        <span class="opacity-50">$</span> <TerminalCommand text="ls ./projects" />{{ ' ' }}
        <span class="projects-comment"># {{ $t('projects.intro') }}</span>
      </p>
    </header>

    <ProjectCarousel :items="slides" :label="$t('nav.projects')" eager />
  </div>
</template>

<script lang="ts">
import ProjectCarousel from '../components/ProjectCarousel.vue'
import { PROJECT_PAGES, type Slide } from '../projects'

/** The projects with a page, then the one in the works */
const SLIDES: Slide[] = [
  ...PROJECT_PAGES,
  { id: 'coming-soon', name: 'Coming soon', status: 'soon' },
]

export default {
  name: 'ProjectsScreen',
  components: { ProjectCarousel },
  data() {
    return { slides: SLIDES }
  },
}
</script>

<style scoped>
/* One screen: the header, then the carousel in the space that is left. */
.projects-page {
  --gutter: max(1.5rem, calc((100% - 1536px) / 2 + 1.5rem));
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  width: 100%;
}
.projects-head {
  padding: clamp(1rem, 3.5vh, 2.25rem) var(--gutter) 0;
}
.projects-intro {
  margin-top: clamp(0.5rem, 1.5vh, 1.25rem);
}
.projects-comment {
  margin-left: 0.5rem;
  color: var(--color-text-muted);
}
</style>
