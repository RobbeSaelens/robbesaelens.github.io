import { expect, test, type Page } from '@playwright/test'

/**
 * The ring behind the hero photo (Orb from Vue Bits, through PhotoOrb.vue): it only
 * mounts with a real GPU and WebGL2, it is decoration a screen reader never meets, the
 * photo stays on top of it and keeps the pointer, and it draws nothing while the page
 * is covered. Headless Chrome is software WebGL, so a GPU is pretended where needed
 * (gpu.ts reads the renderer's name).
 */

async function pretendGpu(page: Page) {
  await page.addInitScript(() => {
    const UNMASKED_RENDERER_WEBGL = 0x9246
    const getParameter = WebGLRenderingContext.prototype.getParameter
    WebGLRenderingContext.prototype.getParameter = function (
      this: WebGLRenderingContext,
      name: number,
    ) {
      return name === UNMASKED_RENDERER_WEBGL || name === this.RENDERER
        ? 'Test GPU'
        : getParameter.call(this, name)
    }
  })
}

async function open(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem('intro-seen', '1'))
  await page.goto('/')
  await expect(page.locator('#main-content')).toBeVisible()
}

test('the ring mounts behind the photo, as decoration only', async ({ page, isMobile }) => {
  await pretendGpu(page)
  await open(page)
  const orb = page.locator('.photo-orb')
  await expect(orb).toHaveCount(1)
  await expect(orb).toHaveAttribute('aria-hidden', 'true')
  await expect(orb.locator('canvas')).toHaveCount(1)
  // The canvas says nothing to a screen reader, and the photo keeps its own name
  await expect(page.locator('img.photo-img')).toHaveAttribute('alt', 'Robbe Saelens')

  const stacked = await page.evaluate(() => {
    const photo = document.querySelector('.photo-img')!
    const ring = document.querySelector('.photo-orb')!
    return {
      photo: getComputedStyle(photo).zIndex,
      ring: getComputedStyle(ring).zIndex,
      pointer: getComputedStyle(ring).pointerEvents,
      shown: getComputedStyle(ring).display,
    }
  })
  expect(Number(stacked.photo)).toBeGreaterThan(Number(stacked.ring))
  expect(stacked.pointer).toBe('none')
  // A phone's photo is a wide card, not a circle: no ring there
  expect(stacked.shown).toBe(isMobile ? 'none' : 'block')
})

test('without a GPU there is no ring at all', async ({ page }) => {
  // No pretendGpu: gpu.ts sees the software renderer, as a visitor without one would
  await open(page)
  await expect(page.locator('.photo-orb')).toHaveCount(0)
})

test('with reduced motion it holds still', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await pretendGpu(page)
  await page.addInitScript(() => {
    const draws = { n: 0 }
    Object.assign(window, { __orbDraws: () => draws.n })
    const arrays = WebGL2RenderingContext.prototype.drawArrays
    WebGL2RenderingContext.prototype.drawArrays = function (
      this: WebGL2RenderingContext,
      ...args: Parameters<typeof arrays>
    ) {
      draws.n++
      return arrays.apply(this, args)
    }
  })
  await open(page)
  await expect(page.locator('.photo-orb canvas')).toHaveCount(1)
  const count = () =>
    page.evaluate(() => (window as unknown as { __orbDraws: () => number }).__orbDraws())
  await expect.poll(count).toBeGreaterThan(0)
  // It draws its ring, then rests: no loop runs for something that never moves
  await expect
    .poll(async () => {
      const before = await count()
      await page.waitForTimeout(400)
      return (await count()) - before
    })
    .toBe(0)
  await context.close()
})
