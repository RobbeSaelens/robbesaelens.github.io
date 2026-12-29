import { createRouter, Router, RouterHistory, RouteRecordRaw } from 'vue-router'
import { applyLocale, preferredLocale } from '../i18n'
import { localeOfPath, localizedPath, type Locale } from '../localePath'

/**
 * A route's lazy component. The router starts loading every component of a route at
 * once but only handles each when its turn comes; when an earlier one fails, the rest
 * are never handled, and their failures would surface as unhandled rejections. The
 * router still gets the failure (router.onError below), this just marks it as seen.
 */
function lazy<T>(load: () => Promise<T>): () => Promise<T> {
  return () => {
    const loading = load()
    loading.catch(() => {})
    return loading
  }
}

/**
 * Every page, once. Each is served in English at its path and in Dutch under
 * /nl (see localized() below); meta.nl holds the Dutch title and description.
 * A project page's meta.image is its real screenshot, which its JSON-LD names; what
 * a link to any page shows is its share image (src/seo/share.ts).
 */
const pages: RouteRecordRaw[] = [
  {
    path: '',
    name: 'Home',
    component: lazy(() => import('../screens/Index.vue')),
    meta: {
      title: 'Full-Stack Web Developer',
      description:
        'Robbe Saelens is a full-stack web developer from Geluwe, Belgium, working at Dynamate. Portfolio of work in Vue, TypeScript, React, Next.js, Laravel and Drupal.',
      nl: {
        title: 'Full-stack webontwikkelaar',
        description:
          'Robbe Saelens is full-stack webontwikkelaar uit Geluwe en werkt bij Dynamate. Portfolio met werk in Vue, TypeScript, React, Next.js, Laravel en Drupal.',
      },
    },
  },
  {
    path: 'contact',
    name: 'Contact',
    component: lazy(() => import('../screens/Contact.vue')),
    meta: {
      title: 'About me',
      description:
        'About Robbe Saelens: education in Multimedia & Creative Technology, experience as PHP, Magento and Drupal backend developer, and how to get in touch.',
      nl: {
        title: 'Over mij',
        description:
          'Over Robbe Saelens: opleiding Multimedia en Creatieve Technologie, ervaring als PHP-, Magento- en Drupal-backendontwikkelaar, en hoe je hem bereikt.',
      },
      fit: true,
    },
  },
  {
    path: 'drupal',
    name: 'Drupal',
    component: lazy(() => import('../screens/Drupal.vue')),
    meta: {
      title: 'Drupal contributions',
      description:
        'Drupal contributions by Robbe Saelens, backend developer at Dynamate: credited fixes, merge requests and issues he opened or took part in on drupal.org.',
      nl: {
        title: 'Drupal-bijdragen',
        description:
          'Drupal-bijdragen van Robbe Saelens, backendontwikkelaar bij Dynamate: credits, merge requests en issues op drupal.org die hij opende of mee oploste.',
      },
    },
  },
  {
    path: 'privacy',
    name: 'Privacy',
    component: lazy(() => import('../screens/Privacy.vue')),
    meta: {
      title: 'Privacy',
      description:
        'How robbesaelens.be handles personal data: hosting, cookieless statistics, the AI chatbot, and your rights under the GDPR. No cookies, no tracking.',
      nl: {
        title: 'Privacy',
        description:
          'Hoe robbesaelens.be met persoonsgegevens omgaat: hosting, statistieken zonder cookies, de AI-chatbot en je rechten onder de AVG. Geen tracking.',
      },
    },
  },
  {
    path: 'projects',
    name: 'Projects',
    component: lazy(() => import('../screens/Projects.vue')),
    meta: {
      title: 'Projects',
      description:
        'Projects by Robbe Saelens: Exulta, Scan2Talk, VHS Service, Dustboard (a robot vacuum dashboard) and Tally Stal. Laravel, React, Vue, Next.js, Python.',
      nl: {
        title: 'Projecten',
        description:
          'Projecten van Robbe Saelens: Exulta, Scan2Talk, VHS Service, Dustboard (een dashboard voor robots) en Tally Stal. Laravel, React, Vue, Next.js, Python.',
      },
      fit: true,
    },
  },
  {
    path: 'exultadetail',
    name: 'ExultaDetail',
    component: lazy(() => import('../screens/details/Exulta.vue')),
    meta: {
      title: 'Exulta - Stretch tent rental website',
      description:
        'Exulta v2 by Robbe Saelens, live at exulta.be: stretch tent rental site with catalog, tent calculator and blog. Laravel 13, React 19, Filament 5.',
      image: '/exulta-home.jpg',
      nl: {
        title: 'Exulta - Website voor tentverhuur',
        description:
          'Exulta v2 door Robbe Saelens, live op exulta.be: website voor stretchtentverhuur met catalogus, tentcalculator en blog. Laravel 13, React 19, Filament 5.',
      },
    },
  },
  {
    path: 'vhsdetail',
    name: 'VHSDetail',
    component: lazy(() => import('../screens/details/VHS.vue')),
    meta: {
      title: 'VHS Service - Equestrian arena website',
      description:
        'VHS Service by Robbe Saelens: trilingual Next.js 16 site for a riding arena builder in Geluwe, photo-led with GSAP motion and local SEO. In rebranding.',
      image: '/vhs-home.jpg',
      nl: {
        title: 'VHS Service - Website voor paardenpistes',
        description:
          "VHS Service door Robbe Saelens: drietalige Next.js 16-site voor een bouwer van paardenpistes in Geluwe, met grote foto's, GSAP en lokale SEO. In rebranding.",
      },
    },
  },
  {
    path: 'dustboarddetail',
    name: 'DustboardDetail',
    component: lazy(() => import('../screens/details/Dustboard.vue')),
    meta: {
      title: 'Dustboard - Dashboard for iRobot Roomba robots',
      description:
        'Dustboard by Robbe Saelens: open-source, self-hosted dashboard for iRobot Roomba robots, with a live map, schedules and Home Assistant. Python.',
      image: '/dustboard-home.jpg',
      nl: {
        title: 'Dustboard - Dashboard voor iRobot Roomba-robots',
        description:
          "Dustboard door Robbe Saelens: open-source, zelf gehost dashboard voor iRobot Roomba-robots, met live kaart, schema's en Home Assistant. Python.",
      },
    },
  },
  {
    path: 'scan2talkdetail',
    name: 'Scan2TalkDetail',
    component: lazy(() => import('../screens/details/Scan2Talk.vue')),
    meta: {
      title: 'Scan2Talk - Student wellbeing check-in PWA',
      description:
        'Scan2Talk by Robbe Saelens, live at scan2talk.be: students scan a QR poster to share how they feel; educators get trends and an anonymous chat.',
      image: '/scan2talk-home.jpg',
      nl: {
        title: 'Scan2Talk - Welzijnscheck-in voor leerlingen',
        description:
          'Scan2Talk door Robbe Saelens, live op scan2talk.be: leerlingen scannen een QR-poster en delen hoe ze zich voelen; begeleiders zien trends en een anonieme chat.',
      },
    },
  },
  {
    path: 'tallystaldetail',
    name: 'TallyStalDetail',
    component: lazy(() => import('../screens/details/TallyStal.vue')),
    meta: {
      title: 'Tally Stal - Stable cost tracker',
      description:
        'Tally Stal by Robbe Saelens: stable costs per horse, entered on the phone even offline, with stock and month totals. Self-hosted FastAPI, SQLite and React.',
      image: '/tally-stal-home.jpg',
      nl: {
        title: 'Tally Stal - Stalkosten bijhouden',
        description:
          'Tally Stal door Robbe Saelens: stalkosten per paard, op de gsm ingegeven, ook offline, met voorraad en maandtotalen. Zelf gehost met FastAPI, SQLite en React.',
      },
    },
  },
]

/** The pages for one language: Dutch paths and names get /nl and "-nl". */
function localized(locale: 'en' | 'nl'): RouteRecordRaw[] {
  return pages.map((page) => {
    const { nl, ...meta } = (page.meta ?? {}) as Record<string, unknown> & {
      nl?: { title: string; description: string }
    }
    if (locale === 'en') return { ...page, meta: { ...meta, locale } } as RouteRecordRaw
    return {
      ...page,
      path: page.path ? `nl/${page.path}` : 'nl',
      name: `${String(page.name)}-nl`,
      meta: { ...meta, ...nl, locale },
    } as RouteRecordRaw
  })
}

/**
 * Old URLs of pages that moved, old → new, in English (the Dutch ones follow).
 * They are public and may be linked or indexed, so they keep working: the router
 * sends them on, and the prerenderer writes a page for each that sends visitors
 * and crawlers on (scripts/prerender.mjs). They are not in the sitemap.
 */
const REDIRECTS: Record<string, string> = {
  // Stal Manager was renamed to Stable Manager, and Stable Manager's page became Tally Stal's
  '/stalmanagerdetail': '/tallystaldetail',
  '/stablemanagerdetail': '/tallystaldetail',
}

/** Every old URL in both languages, with the new URL it moved to. */
export const redirects: { from: string; to: string }[] = (['en', 'nl'] as const).flatMap((locale) =>
  Object.entries(REDIRECTS).map(([from, to]) => ({
    from: localizedPath(from, locale),
    to: localizedPath(to, locale),
  })),
)

export const routes: RouteRecordRaw[] = [
  {
    // One layout for both languages, so switching language doesn't remount it.
    path: '/',
    component: lazy(() => import('../components/holders/AppHolder.vue')),
    children: [
      ...localized('en'),
      ...localized('nl'),
      // Any other URL: the not-found page, in the same layout (header, footer, skip link)
      {
        path: ':pathMatch(.*)*',
        name: 'ClientError',
        component: lazy(() => import('../screens/generic/ClientError.vue')),
        meta: {
          title: 'Page Not Found',
          description: 'The page you are looking for does not exist.',
          errorCode: '404',
          noindex: true,
        },
      },
    ],
  },
  // Query and hash go along with the redirect.
  ...redirects.map(({ from, to }): RouteRecordRaw => ({ path: from, redirect: to })),
]

/** A dynamic import that failed, as Chrome, Safari and Firefox word it, or a chunk's CSS Vite couldn't preload. */
const CHUNK_FAILED =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i

/** Set once router.onError below is loading a page in full, so its failed navigation needs no report. */
let reloading = false
export const isReloading = (): boolean => reloading

/** Room above a part of a page that a link scrolls to: the sticky header (AppHeader.vue) and some air. */
const HEADER_ROOM = 96

/**
 * Shared factory so the client entry and the prerenderer stay in sync. The
 * history is injected because the prerenderer must not touch `window`.
 */
export function createAppRouter(history: RouterHistory): Router {
  const router = createRouter({
    history,
    routes,
    // A new page starts at the top; back and forward return to where you were. A link to
    // a part of a page goes there, clear of the sticky header. On a page whose hash picks
    // what it shows (meta.hashTabs) the hash is a chapter, not a place in the page: it
    // opens at its top, also when only the hash changes.
    scrollBehavior(to, from, savedPosition) {
      if (savedPosition) return savedPosition
      if (to.meta.hashTabs) return { top: 0 }
      if (to.hash && typeof document !== 'undefined' && document.getElementById(to.hash.slice(1))) {
        return { el: to.hash, top: HEADER_ROOM }
      }
      return { top: 0 }
    },
  })

  let firstVisit = typeof window !== 'undefined'
  router.beforeEach((to) => {
    const locale = (to.meta.locale as Locale | undefined) ?? localeOfPath(to.path)
    // The first page of a visit opens in the visitor's language: always after an
    // explicit choice in the switcher, and by browser language only on the plain
    // root "/" (a /nl/... URL or a shared deep link keeps its language). Crawlers
    // report English and never store a choice, so each URL keeps its own language.
    if (firstVisit) {
      firstVisit = false
      const preferred = preferredLocale()
      const applies = preferred && (preferred.explicit || to.path === '/')
      if (applies && preferred.locale !== locale && to.meta.locale) {
        return {
          path: localizedPath(to.path, preferred.locale),
          query: to.query,
          hash: to.hash,
          replace: true,
        }
      }
    }
    applyLocale(locale)
  })

  // A page's lazy chunk that no longer loads, mostly in a tab opened before a deploy
  // (its hashed chunks are gone): load that page in full, which fetches the new build.
  // Once per URL, so a chunk that stays missing doesn't reload the page forever.
  router.onError((error, to) => {
    if (typeof window === 'undefined' || !CHUNK_FAILED.test(String((error as Error)?.message)))
      return
    const key = `chunk-reload:${to.fullPath}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    reloading = true
    location.assign(to.fullPath)
  })
  return router
}
