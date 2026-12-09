<template>
  <!-- Real screenshots of the app, with demo data (invented horses, products and costs) -->
  <ProjectPage :project="project" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ProjectPage from '../../components/project/ProjectPage.vue'
import { tallyStal } from './data'

const { t } = useI18n({ useScope: 'global' })

const project = computed(() => tallyStal(t))
</script>
