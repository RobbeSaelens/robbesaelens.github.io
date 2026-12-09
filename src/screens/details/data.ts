/**
 * The project pages' data, one builder per page: the pages next to this file hand it to
 * the template (ProjectPage.vue), and src/llms.ts writes it into /llms.txt for the
 * chatbot. Texts come through `t`, so the same builder serves both languages.
 */
import type { ProjectEntry } from '../../projects'
import { indexItems, type IndexItem, type ProjectData, type ProjectShotData, type Translate } from '../../components/project/project'

export function exulta(t: Translate): ProjectData {
  return {
    id: 'exulta',
    name: t('exulta.title'),
    file: 'exulta-project.md',
    status: { kind: 'live', label: t('project.live') },
    links: [
      { label: t('exulta.visitSite'), href: 'https://exulta.be' },
      { label: t('exulta.tryCalculator'), href: 'https://exulta.be/tentcalculator' },
    ],
    about: t('exulta.aboutText'),
    tags: ['Laravel 13', 'React 19', 'Inertia.js', 'Filament 5', 'Tailwind CSS 4', 'MySQL'],
    languages: ['PHP 8.4', 'Laravel 13', 'React 19', 'Inertia.js 3', 'Filament 5', 'Tailwind CSS 4', 'SCSS', 'MySQL'],
    tools: [
      'Vite 8',
      'GitHub Actions',
      'Playwright',
      'Lighthouse',
      'Spatie Media Library',
      'Spatie Backup',
      'Filament Shield',
      'Ziggy',
      'Pint',
    ],
    url: 'exulta.be',
    desktop: { src: '/exulta-home.jpg', width: 1600, height: 1000, alt: t('exulta.alt'), caption: 'exulta.be' },
    phone: {
      src: '/exulta-mobile.jpg',
      width: 738,
      height: 1600,
      alt: t('exulta.alt'),
      caption: `exulta.be — ${t('projects.shotMobile')}`,
    },
    features: indexItems(t, 'exulta', 'feature', ['Catalog', 'Calculator', 'Admin', 'Content', 'Seo', 'Perf']),
    repo: { key: 'exulta' },
  }
}

export function scan2talk(t: Translate): ProjectData {
  return {
    id: 'scan2talk',
    name: t('scan2talk.title'),
    file: 'scan2talk-project.md',
    status: { kind: 'live', label: t('project.live') },
    links: [{ label: t('scan2talk.visitSite'), href: 'https://scan2talk.be' }],
    about: t('scan2talk.aboutText'),
    tags: ['Laravel', 'Vue.js', 'Inertia.js', 'PWA', 'PostgreSQL', 'Chart.js'],
    languages: ['PHP 8.3', 'Laravel 13', 'Vue.js 3', 'Inertia.js 2', 'PostgreSQL', 'Tailwind CSS 3', 'Chart.js'],
    tools: [
      'Laravel Cloud',
      'Vite 8',
      'Laravel Breeze',
      'Spatie Permissions',
      'Google2FA',
      'Simple QR Code',
      'Ziggy',
      'Larastan',
      'Pint',
    ],
    url: 'scan2talk.be',
    desktop: { src: '/scan2talk-home.jpg', width: 1600, height: 1000, alt: t('scan2talk.alt'), caption: 'scan2talk.be' },
    phone: {
      src: '/scan2talk-mobile.jpg',
      width: 738,
      height: 1600,
      alt: t('scan2talk.alt'),
      caption: `scan2talk.be — ${t('projects.shotMobile')}`,
    },
    features: indexItems(t, 'scan2talk', 'feature', ['Qr', 'Chat', 'Dashboard', 'Roles', 'Pwa', 'Privacy']),
    repo: { key: 'scan2talk' },
  }
}

/** Scan2Talk's own block: how a check-in works, in three steps. */
export function scan2talkCheckIn(t: Translate): { title: string; steps: IndexItem[] } {
  return { title: t('scan2talk.flowTitle'), steps: indexItems(t, 'scan2talk', 'flowStep', ['1', '2', '3']) }
}

export function vhs(t: Translate): ProjectData {
  return {
    id: 'vhs',
    name: t('vhs.title'),
    file: 'vhs-project.md',
    status: { kind: 'rebranding', label: t('vhs.rebrandingBadge'), note: t('vhs.notLiveYet') },
    links: [],
    about: t('vhs.aboutText'),
    tags: ['Next.js 16', 'React 19', 'TypeScript', 'GSAP', 'Tailwind CSS', 'i18n'],
    languages: ['TypeScript', 'Next.js 16', 'React 19', 'Tailwind CSS 4', 'GSAP', 'Motion'],
    tools: ['Vercel', 'Turbopack', 'Lenis', 'Resend', 'Vercel Analytics', 'Speed Insights', 'Sentry', 'Playwright', 'ESLint'],
    url: 'VHS Service',
    desktop: {
      src: '/vhs-home.jpg',
      width: 1600,
      height: 1000,
      alt: t('vhs.alt'),
      caption: `VHS Service — ${t('projects.shotDesktop')}`,
    },
    phone: {
      src: '/vhs-mobile.jpg',
      width: 738,
      height: 1600,
      alt: t('vhs.alt'),
      caption: `VHS Service — ${t('projects.shotMobile')}`,
    },
    features: indexItems(t, 'vhs', 'feature', ['Motion', 'I18n', 'Services', 'Seo', 'Forms', 'Gallery']),
    repo: { key: 'vhs' },
  }
}

export function dustboard(t: Translate): ProjectData {
  const repository = 'https://github.com/RobbeSaelens/Dustboard'
  const shot = (src: string, key: string): ProjectShotData => ({
    src,
    width: 1600,
    height: 1000,
    alt: t(`dustboard.alt${key}`),
    caption: `Dustboard — ${t(`dustboard.shot${key}`)}`,
  })
  return {
    id: 'dustboard',
    name: t('dustboard.title'),
    file: 'dustboard-project.md',
    status: { kind: 'live', label: t('project.openSource'), note: t('dustboard.note') },
    links: [
      { label: t('dustboard.visitSite'), href: repository },
      { label: t('dustboard.pypi'), href: 'https://pypi.org/project/dustboard/' },
      { label: t('dustboard.docs'), href: `${repository}/blob/main/dustboard/docs/manual.md` },
    ],
    about: t('dustboard.aboutText'),
    tags: ['Python', 'aiohttp', 'Vanilla JS', 'PWA', 'Docker', 'MQTT'],
    languages: ['Python 3.11', 'aiohttp', 'roombapy-prime', 'JavaScript (no framework)', 'MQTT', 'Home Assistant'],
    tools: ['Docker', 'GHCR', 'PyPI', 'GitHub Actions', 'pytest', 'Ruff', 'launchd', 'systemd', 'Raspberry Pi'],
    url: 'Dustboard',
    desktop: {
      src: '/dustboard-home.jpg',
      width: 1600,
      height: 1000,
      alt: t('dustboard.alt'),
      caption: `Dustboard — ${t('projects.shotDashboard')}`,
    },
    phone: {
      src: '/dustboard-mobile.jpg',
      width: 738,
      height: 1600,
      alt: t('dustboard.alt'),
      caption: `Dustboard — ${t('projects.shotMobile')}`,
    },
    more: [
      shot('/dustboard-map-home.jpg', 'Map'),
      shot('/dustboard-schedule-home.jpg', 'Schedule'),
      shot('/dustboard-stats-home.jpg', 'Stats'),
    ],
    features: indexItems(t, 'dustboard', 'feature', ['Live', 'Clean', 'Care', 'Connect', 'Secure', 'Install']),
    repo: { key: 'dustboard', repository },
  }
}

/**
 * Tally Stal: a private, self-hosted stable cost tracker. Its captures are real, of a second
 * instance with invented demo data (AGENTS.md). No repository block: its repository isn't shown.
 */
export function tallyStal(t: Translate): ProjectData {
  const phone = (src: string, key: string): ProjectShotData => ({
    src,
    width: 738,
    height: 1600,
    alt: t(`tallyStal.alt${key}`),
    caption: `Tally Stal — ${t(`tallyStal.shot${key}`)}`,
  })
  return {
    id: 'tally-stal',
    name: t('tallyStal.title'),
    file: 'tally-stal-project.md',
    status: { kind: 'private', label: t('project.live'), note: t('tallyStal.privateNote'), lock: true },
    links: [],
    about: t('tallyStal.aboutText'),
    tags: ['FastAPI', 'SQLite', 'React 18', 'TypeScript', 'PWA', 'Docker'],
    languages: ['Python 3.13', 'FastAPI', 'SQLAlchemy 2', 'SQLite', 'TypeScript', 'React 18', 'TanStack Query 5', 'ECharts 5'],
    tools: ['Vite 6', 'Alembic', 'pytest', 'Vitest', 'Docker', 'Cloudflare Tunnel', 'Cloudflare Access', 'age', 'GitHub Actions'],
    url: 'Tally Stal',
    desktop: {
      src: '/tally-stal-home.jpg',
      width: 1600,
      height: 1000,
      alt: t('tallyStal.alt'),
      caption: `Tally Stal — ${t('projects.shotDashboard')}`,
    },
    phone: {
      src: '/tally-stal-mobile.jpg',
      width: 738,
      height: 1600,
      alt: t('tallyStal.altMobile'),
      caption: `Tally Stal — ${t('projects.shotMobile')}`,
    },
    more: [
      {
        src: '/tally-stal-costs-home.jpg',
        width: 1600,
        height: 1000,
        alt: t('tallyStal.altCosts'),
        caption: `Tally Stal — ${t('tallyStal.shotCosts')}`,
      },
      phone('/tally-stal-history-mobile.jpg', 'History'),
      phone('/tally-stal-stock-mobile.jpg', 'Stock'),
      phone('/tally-stal-insights-mobile.jpg', 'Insights'),
      phone('/tally-stal-add-mobile.jpg', 'Add'),
    ],
    features: indexItems(t, 'tallyStal', 'feature', ['Split', 'Stock', 'Insights', 'Offline', 'Access', 'Hosting']),
  }
}

/** Every project page's data, by its id in src/projects.ts. */
export const PROJECT_DATA: Record<ProjectEntry['id'], (t: Translate) => ProjectData> = {
  exulta,
  scan2talk,
  vhs,
  dustboard,
  'tally-stal': tallyStal,
}
