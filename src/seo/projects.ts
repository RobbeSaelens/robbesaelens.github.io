// Structured project registry. Feeds the JSON-LD of the project pages (jsonld.ts)
// with what the pages' own meta (title, description, og:image) doesn't hold.
export interface SeoProject {
  path: string
  name: string
  /** The schema.org type of the work: a site, or an app people sign in to */
  type: 'WebSite' | 'WebApplication'
  /** For a WebApplication: one of Google's application categories */
  applicationCategory?: string
  /** The live site, where it is public */
  liveUrl?: string
  /**
   * Its key in src/data/repo-stats.json (dateCreated: the first commit) and in
   * src/data/pagespeed.json; none for a project whose repository isn't counted (Tally Stal)
   */
  stats?: string
  tech: string[]
  /** The programming languages of its code (the repository is private) */
  languages: string[]
  /** Open-source code that is part of the project. */
  sourceCode?: {
    name: string
    description: string
    repository: string
    language: string
    platform: string
    stats: string
  }
}

export const PROJECTS: SeoProject[] = [
  {
    path: '/exultadetail',
    name: 'Exulta',
    type: 'WebSite',
    liveUrl: 'https://exulta.be',
    stats: 'exulta',
    tech: ['Laravel', 'React', 'Inertia.js', 'Filament', 'PHP', 'Tailwind CSS', 'MySQL'],
    languages: ['PHP', 'JavaScript'],
  },
  {
    path: '/vhsdetail',
    name: 'VHS Service',
    type: 'WebSite',
    stats: 'vhs',
    tech: ['Next.js', 'React', 'TypeScript', 'GSAP', 'Tailwind CSS', 'Vercel'],
    languages: ['TypeScript'],
  },
  {
    path: '/scan2talkdetail',
    name: 'Scan2Talk',
    type: 'WebApplication',
    applicationCategory: 'EducationalApplication',
    liveUrl: 'https://scan2talk.be',
    stats: 'scan2talk',
    tech: ['Laravel', 'Vue.js', 'Inertia.js', 'PWA', 'PHP', 'PostgreSQL', 'Chart.js'],
    languages: ['PHP', 'JavaScript'],
  },
  {
    path: '/dustboarddetail',
    name: 'Dustboard',
    type: 'WebApplication',
    applicationCategory: 'UtilitiesApplication',
    stats: 'dustboard',
    tech: ['Python', 'aiohttp', 'JavaScript', 'PWA', 'Docker', 'MQTT'],
    languages: ['Python', 'JavaScript'],
    sourceCode: {
      name: 'Dustboard',
      description:
        'An unofficial, self-hosted dashboard for iRobot Roomba robots on the newer iRobot cloud (Prime / V4). MIT licence.',
      repository: 'https://github.com/RobbeSaelens/Dustboard',
      language: 'Python',
      platform: 'Python 3.11 or newer, Docker, Raspberry Pi, macOS, Linux',
      stats: 'dustboard',
    },
  },
  {
    path: '/tallystaldetail',
    name: 'Tally Stal',
    type: 'WebApplication',
    applicationCategory: 'LifestyleApplication',
    tech: ['FastAPI', 'Python', 'SQLite', 'React', 'TypeScript', 'PWA', 'Docker'],
    languages: ['Python', 'TypeScript'],
  },
]

export const SKILLS: string[] = [
  'Vue.js',
  'Nuxt',
  'TypeScript',
  'JavaScript',
  'React',
  'Next.js',
  'Laravel',
  'PHP',
  'NestJS',
  'Node.js',
  'Drupal',
  'GraphQL',
  'Prisma',
  'PostgreSQL',
  'MongoDB',
  'TailwindCSS',
  'UnoCSS',
  'Azure',
  'Full-stack web development',
]
