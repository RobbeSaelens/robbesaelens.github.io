<template>
  <!-- Real screenshots of the app, with demo data (no real robot or home) -->
  <ProjectPage :project="project" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ProjectPage from '../../components/project/ProjectPage.vue'
import { dustboard } from './data'

const { t } = useI18n({ useScope: 'global' })

const project = computed(() => dustboard(t))
</script>
