import type { Page } from '@playwright/test'

/** The project slides, and the screenshot on each one's screen. */
export const SLIDES = [
  { name: 'Exulta', screenshot: '/exulta-home.jpg' },
  { name: 'Scan2Talk', screenshot: '/scan2talk-home.jpg' },
  { name: 'Stable Manager', screenshot: '/stable-manager-home.jpg' },
  { name: 'VHS Service', screenshot: '/vhs-home.jpg' },
  { name: 'Dustboard', screenshot: '/dustboard-home.jpg' },
]

/**
 * The current slide's stage against the caption under it, and where the 3D screen
 * (ScreenSlab3D.vue) is drawn: the union of its visible faces.
 */
export function measureCurrentSlide(page: Page) {
  return page.evaluate(() => {
    const car = document.querySelector('.car')!
    const slide = car.querySelector('.car-slide.is-current')!
    const stage = slide.querySelector('.car-stage')!.getBoundingClientRect()
    const track = car.querySelector('.car-track')!.getBoundingClientRect()
    const caption = slide.querySelector('.car-caption')!.getBoundingClientRect()
    const shot = slide.querySelector<HTMLImageElement>('img.sc-shot')!
    let x0 = Infinity
    let y0 = Infinity
    let x1 = -Infinity
    let y1 = -Infinity
    for (const face of slide.querySelectorAll('.sc-front, .sc-back, .sc-edge')) {
      const r = face.getBoundingClientRect()
      x0 = Math.min(x0, r.left)
      y0 = Math.min(y0, r.top)
      x1 = Math.max(x1, r.right)
      y1 = Math.max(y1, r.bottom)
    }
    return {
      screenshot: shot.getAttribute('src'),
      loaded: shot.complete && shot.naturalWidth > 0,
      left: stage.left - caption.left,
      right: stage.right - caption.right,
      /**
       * The whole screen is shown: it may reach a little past its stage (into the
       * space above it, give or take the sway), but the carousel doesn't cut it off
       * and it stays clear of the caption under it
       */
      inside:
        y0 >= track.top &&
        y1 <= caption.top &&
        x0 >= stage.left - stage.width * 0.06 &&
        x1 <= stage.right + stage.width * 0.06,
      /** How much of the stage the screen takes, across or down (whichever limits it) */
      share: Math.max((x1 - x0) / stage.width, (y1 - y0) / stage.height),
      /** Its height against the stage's: over 1 when it reaches past it */
      height: (y1 - y0) / stage.height,
    }
  })
}
