import { expect, test, type Locator, type Page } from '@playwright/test'

/**
 * The Vue Bits effects on cards and screenshots add an effect and change nothing else:
 * - GlowCard (SpotlightCard): a teal glow under the text of the project pages' features
 *   (the numbered index), the Drupal panels and the about page's text cards, following
 *   the mouse;
 * - ShotGlare (GlareHover): a glass sweep inside the project pages' screenshot buttons;
 * - PhotoRipple (RippleDistortion): water ripples under the mouse on the about photos.
 * The cards and buttons keep their tags, classes, text and clicks, the effects only
 * follow a mouse (no touch, no reduced motion), and the about photos stay real images.
 * The headless browser has no GPU (its WebGL is SwiftShader, which gpu.ts turns down), so
 * PhotoRipple stays off; the tests marked "pretend GPU" let it run on SwiftShader to check
 * how it behaves, not how it looks (AGENTS.md says how to see it).
 */

// The project pages (the tools page's captures and switch: vue-bits-tools.spec.ts)
const DETAILS = [
  '/exultadetail',
  '/scan2talkdetail',
  '/vhsdetail',
  '/dustboarddetail',
  '/tallystaldetail',
]

/** The screenshots in a project page's lightbox after the two at the top (`more` in its data) */
const MORE_SHOTS: Record<string, number> = { '/dustboarddetail': 3, '/tallystaldetail': 5 }

/** The glow colours (--color-spotlight in terminal-theme.css), as computed. */
const GLOW = { light: 'rgba(13, 148, 136, 0.14)', dark: 'rgba(45, 212, 191, 0.2)' }

/** Blocks third-party requests and collects every same-origin error (as in smoke.spec.ts). */
async function guard(page: Page) {
  const errors: string[] = []
  await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort())
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return
    if (/ERR_FAILED|ERR_BLOCKED|cloudflareinsights/i.test(msg.text())) return
    errors.push(`console: ${msg.text()}`)
  })
  page.on('response', (res) => {
    if (res.url().startsWith('http://localhost') && res.status() >= 400) {
      errors.push(`HTTP ${res.status()} ${res.url()}`)
    }
  })
  return errors
}

/**
 * Pretends the headless browser's software WebGL is a GPU (gpu.ts reads the renderer's
 * name), so the WebGL effects mount, and counts each canvas's draw calls (`__draws`).
 */
async function pretendGpu(page: Page) {
  await page.addInitScript(() => {
    const UNMASKED_RENDERER_WEBGL = 0x9246
    const getParameter = WebGLRenderingContext.prototype.getParameter
    WebGLRenderingContext.prototype.getParameter = function (this: WebGLRenderingContext, name: number) {
      return name === UNMASKED_RENDERER_WEBGL || name === this.RENDERER ? 'Test GPU' : getParameter.call(this, name)
    }
    const draws = new WeakMap<object, number>()
    Object.assign(window, { __draws: (canvas: object) => draws.get(canvas) ?? 0 })
    for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
      for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
        const draw = Reflect.get(proto, name)
        if (typeof draw !== 'function') continue
        Reflect.set(proto, name, function (this: WebGLRenderingContext, ...args: unknown[]) {
          draws.set(this.canvas, (draws.get(this.canvas) ?? 0) + 1)
          return draw.apply(this, args)
        })
      }
    }
  })
}

/** How often a canvas has drawn (with pretendGpu). */
const drawsOf = (canvas: Locator) =>
  canvas.evaluate((c) => (window as unknown as { __draws: (c: object) => number }).__draws(c))

/** Opens a page once the client app has replaced the prerendered HTML. */
async function open(page: Page, route: string, theme: 'light' | 'dark' = 'light') {
  await page.addInitScript((t) => {
    sessionStorage.setItem('intro-seen', '1')
    localStorage.setItem('theme', t)
  }, theme)
  await page.goto(route)
  await expect(page.locator('#main-content')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

/** Scrolls a card into view and waits until it has risen in and stands still. */
async function settle(card: Locator) {
  await card.scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      card.evaluate(
        (e) => getComputedStyle(e).opacity === '1' && e.getAnimations().every((a) => a.playState === 'finished'),
      ),
    )
    .toBe(true)
}

/** The glow layer of a card: SpotlightCard's first child. */
const glowOf = (card: Locator) => card.locator(':scope > div').first()

/** The glare layer of a screenshot button: GlareHover's first child. */
const glareOf = (button: Locator) => button.locator(':scope > span > span').first()

const style = (el: Locator, property: string) =>
  el.evaluate((e, p) => getComputedStyle(e).getPropertyValue(p), property)

for (const route of DETAILS) {
  test.describe(`${route}`, () => {
    test('the features index keeps its markup, with the glow layer under its text', async ({ page, request }) => {
      const errors = await guard(page)
      await open(page, route)
      const cards = page.locator('.index-item')
      const count = await cards.count()
      expect(count).toBeGreaterThan(0)
      for (const card of await cards.all()) {
        expect(await card.evaluate((e) => e.tagName)).toBe('LI')
        await expect(card).toHaveClass(/\breveal\b/)
        await expect(card.locator('.index-title')).not.toBeEmpty()
        // In the HTML whether it shows or is folded (phones)
        expect(await card.locator('.index-text').textContent()).toMatch(/\w{3,}/)
        // The glow lies under its text
        expect(await style(card, 'isolation')).toBe('isolate')
        const glow = glowOf(card)
        expect(await style(glow, 'z-index')).toBe('-1')
        expect(await style(glow, 'pointer-events')).toBe('none')
        expect(await style(glow, 'opacity')).toBe('0')
      }
      // The look comes from the page, not from SpotlightCard: a hairline over each, no box
      const first = cards.first()
      expect(await style(first, 'border-top-width')).toBe('1px')
      expect(await style(first, 'background-color')).toBe('rgba(0, 0, 0, 0)')

      // Prerendered: the same items, in an ordered list
      const html = await (await request.get(route)).text()
      expect(html.match(/<li class="[^"]*\bindex-item reveal\b[^"]*"/g) ?? []).toHaveLength(count)
      expect(errors).toEqual([])
    })

    test('screenshot buttons look and click as before, with the glare inside', async ({ page, request }) => {
      const errors = await guard(page)
      await open(page, route)
      const buttons = page.locator('button.shot')
      const count = await buttons.count()
      expect(count).toBeGreaterThanOrEqual(2)

      for (let i = 0; i < count; i++) {
        const button = buttons.nth(i)
        await button.scrollIntoViewIfNeeded()
        await expect(button).toHaveAttribute('aria-label', /^Open .+ screenshot full screen$/)
        await expect(button.locator('img')).toHaveAttribute('alt', /.+/)
        // GlareHover's own box is undone: a plain block filling the button, no border,
        // the button's cursor, the screenshot as wide as before
        const box = button.locator(':scope > span')
        await expect(box).toHaveCount(1)
        const layout = await button.evaluate((b) => {
          const inner = b.firstElementChild as HTMLElement
          const cs = getComputedStyle(b)
          const content = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
          const is = getComputedStyle(inner)
          return {
            display: is.display,
            border: is.borderTopWidth,
            cursor: is.cursor === cs.cursor,
            background: is.backgroundColor,
            innerWidth: inner.getBoundingClientRect().width,
            content,
            imgWidth: b.querySelector('img')!.getBoundingClientRect().width,
          }
        })
        expect(layout.display).toBe('block')
        expect(layout.border).toBe('0px')
        expect(layout.cursor, "the button's cursor").toBe(true)
        expect(layout.background).toBe('rgba(0, 0, 0, 0)')
        expect(Math.abs(layout.innerWidth - layout.content)).toBeLessThanOrEqual(1)
        expect(Math.abs(layout.imgWidth - layout.content)).toBeLessThanOrEqual(1)

        // Still opens the lightbox at its own screenshot (Dustboard's and Tally Stal's further
        // screenshots follow the two)
        await button.click()
        const dialog = page.getByRole('dialog')
        await expect(dialog.locator('.lightbox-caption')).toContainText(`${i + 1} / ${count + (MORE_SHOTS[route] ?? 0)}`)
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      }

      // Prerendered: no <div> inside a <button>, which may only hold phrasing content
      const html = await (await request.get(route)).text()
      const inside = [...html.matchAll(/<button[^>]*class="[^"]*\bshot\b[^>]*>([\s\S]*?)<\/button>/g)].map((m) => m[1])
      expect(inside).toHaveLength(count)
      for (const content of inside) expect(content).not.toContain('<div')
      expect(errors).toEqual([])
    })
  })
}

test.describe('with a mouse', () => {
  test.skip(({ isMobile }) => isMobile, 'mouse only')

  for (const theme of ['light', 'dark'] as const) {
    test(`a feature glows teal where the mouse is, and stops when it leaves (${theme})`, async ({ page }) => {
      const errors = await guard(page)
      await open(page, '/exultadetail', theme)
      const card = page.locator('.index-item').nth(1)
      await settle(card)
      const glow = glowOf(card)

      await card.hover({ position: { x: 60, y: 40 } })
      await expect.poll(() => style(glow, 'opacity')).toBe('0.6')
      const background = await style(glow, 'background-image')
      expect(background).toContain(GLOW[theme])
      const [, x, y] = background.match(/circle at ([\d.]+)px ([\d.]+)px/) ?? []
      expect(Math.abs(Number(x) - 60)).toBeLessThanOrEqual(2)
      expect(Math.abs(Number(y) - 40)).toBeLessThanOrEqual(2)

      await page.mouse.move(2, 2)
      await expect.poll(() => style(glow, 'opacity')).toBe('0')
      expect(errors).toEqual([])
    })
  }

  test('a screenshot gets one glass sweep when the mouse enters it', async ({ page }) => {
    const errors = await guard(page)
    await open(page, '/vhsdetail')
    const button = page.locator('button.shot-desktop')
    const glare = glareOf(button)
    expect(await style(glare, 'background-image')).toContain('rgba(255, 255, 255, 0.3)')
    expect(await glare.evaluate((e) => e.style.backgroundPosition)).toMatch(/^-100% -100%/)
    await button.hover()
    expect(await glare.evaluate((e) => e.style.backgroundPosition)).toMatch(/^100% 100%/)
    // Once: back without a sweep when the mouse leaves
    await page.mouse.move(2, 2)
    expect(await glare.evaluate((e) => e.style.backgroundPosition)).toMatch(/^-100% -100%/)
    expect(await glare.evaluate((e) => e.style.transition)).toMatch(/none/)
    expect(errors).toEqual([])
  })

  test('the Drupal panels stay labelled sections, and glow too', async ({ page }) => {
    const errors = await guard(page)
    await open(page, '/drupal')
    const panels = page.locator('.panel')
    expect(await panels.count()).toBe(4)
    for (const panel of await panels.all()) {
      expect(await panel.evaluate((e) => e.tagName)).toBe('SECTION')
      await expect(panel).toHaveClass(/\breveal\b/)
      await expect(panel).toHaveAttribute('aria-labelledby', /^drupal-\w+-title$/)
    }
    await expect(page.getByRole('region', { name: 'Merge requests' })).toBeVisible()

    const panel = panels.first()
    await settle(panel)
    await panel.hover({ position: { x: 100, y: 30 } })
    await expect.poll(() => style(glowOf(panel), 'opacity')).toBe('0.6')
    // In Drupal's blue, the page's own accent
    expect(await style(glowOf(panel), 'background-image')).toContain('rgba(6, 120, 190, 0.13)')
    expect(errors).toEqual([])
  })

  test('the about page: text cards glow, photo cards keep their photo', async ({ page }) => {
    const errors = await guard(page)
    await open(page, '/contact')
    for (const name of ['education', 'experience']) {
      const card = page.locator(`.card-${name}`)
      expect(await card.evaluate((e) => e.tagName)).toBe('ARTICLE')
      await expect(card).toHaveClass(/\bhero-in\b.*\babout-card--text\b/)
      await settle(card)
      await card.hover({ position: { x: 80, y: 60 } })
      await expect.poll(() => style(glowOf(card), 'opacity')).toBe('0.6')
    }
    // Without a GPU (headless Chrome) the photos stay plain images: no canvas over them
    for (const card of await page.locator('.about-card--photo').all()) {
      await expect(card.locator('img.card-image')).toBeVisible()
      await expect(card.locator('img.card-image')).toHaveAttribute('alt', /^Robbe Saelens /)
      await expect(card.locator('canvas')).toHaveCount(0)
      await expect(card.locator('.card-title')).toBeVisible()
    }
    expect(errors).toEqual([])
  })

  test('the about photos ripple under the mouse, and draw only then (pretend GPU)', async ({ page }) => {
    const errors = await guard(page)
    await pretendGpu(page)
    await open(page, '/contact')
    await expect(page.locator('.site-veil canvas'), 'the pretend GPU works').toHaveCount(1)

    const cards = page.locator('.about-card--photo')
    for (const card of await cards.all()) {
      // The canvas lies over the real photo, hidden from screen readers and the pointer,
      // and is itself hidden until there is a ripple
      const ripple = card.locator('.photo-ripple')
      await expect(ripple.locator('canvas')).toHaveCount(1)
      await expect(ripple).toHaveAttribute('aria-hidden', 'true')
      expect(await style(ripple, 'pointer-events')).toBe('none')
      expect(await style(ripple.locator('canvas'), 'visibility')).toBe('hidden')
      await expect(card.locator('img.card-image')).toBeVisible()
      await expect(card.locator('img.card-image')).toHaveAttribute('alt', /^Robbe Saelens /)
    }
    const teaching = cards.first()
    const canvas = teaching.locator('canvas')
    const other = cards.nth(1).locator('canvas')
    await settle(teaching)
    await page.waitForTimeout(500)
    expect(await drawsOf(canvas), 'no drawing at rest').toBe(0)

    // The mouse along the caption, which lies on the photo: ripples there too
    const title = (await teaching.locator('.card-title').boundingBox())!
    const box = (await teaching.boundingBox())!
    const y = title.y + title.height / 2
    expect(
      await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.card-body'), [box.x + 40, y]),
    ).toBe(true)
    await page.mouse.move(box.x + 40, y)
    await page.mouse.move(box.x + box.width - 40, y, { steps: 12 })
    await expect.poll(() => drawsOf(canvas)).toBeGreaterThan(0)
    expect(await style(canvas, 'visibility')).toBe('visible')
    expect(await drawsOf(other), 'only the photo under the mouse').toBe(0)

    // The mouse stops: the ripples fade, then the canvas is hidden and draws no more
    await expect.poll(() => style(canvas, 'visibility'), { timeout: 20_000 }).toBe('hidden')
    const stopped = await drawsOf(canvas)
    await page.waitForTimeout(600)
    expect(await drawsOf(canvas)).toBe(stopped)
    expect(errors).toEqual([])
  })

  test('no ripples on the about photos with reduced motion (pretend GPU)', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = await guard(page)
    await pretendGpu(page)
    await open(page, '/contact')
    await expect(page.locator('.site-veil canvas'), 'the pretend GPU works').toHaveCount(1)
    await page.waitForTimeout(300)
    await expect(page.locator('.about-card--photo canvas')).toHaveCount(0)
    await expect(page.locator('.about-card--photo img.card-image')).toHaveCount(2)
    expect(errors).toEqual([])
    await context.close()
  })

  test('no glow and no sweep with reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    const errors = await guard(page)
    await open(page, '/exultadetail')
    const card = page.locator('.index-item').first()
    await card.scrollIntoViewIfNeeded()
    await card.hover()
    await page.waitForTimeout(300)
    expect(await style(glowOf(card), 'background-image')).not.toContain('rgba(13, 148, 136')
    expect(await style(glareOf(page.locator('button.shot-desktop')), 'background-image')).toContain('rgba(255, 255, 255, 0)')
    expect(errors).toEqual([])
    await context.close()
  })
})

test.describe('on a touch screen', () => {
  test.skip(({ isMobile }) => !isMobile, 'touch only')

  test('a tap leaves no glow on a card and no glare on a screenshot', async ({ page }) => {
    const errors = await guard(page)
    await open(page, '/scan2talkdetail')
    const card = page.locator('.index-item').first()
    await settle(card)
    await card.tap()
    await page.waitForTimeout(700)
    expect(await style(glowOf(card), 'opacity')).toBe('0')
    expect(await style(glowOf(card), 'background-image')).not.toContain('rgba(13, 148, 136')
    expect(await style(glareOf(page.locator('button.shot-phone')), 'background-image')).toContain('rgba(255, 255, 255, 0)')
    expect(errors).toEqual([])
  })

  test('the about photos stay plain images, so the cards still swipe (pretend GPU)', async ({ page }) => {
    const errors = await guard(page)
    await pretendGpu(page)
    await open(page, '/contact')
    await expect(page.locator('.site-veil canvas'), 'the pretend GPU works').toHaveCount(1)
    await page.waitForTimeout(300)
    await expect(page.locator('.about-card--photo canvas')).toHaveCount(0)
    await expect(page.locator('.about-card--photo img.card-image')).toHaveCount(2)
    expect(errors).toEqual([])
  })
})

test('the about photos are real images with alt text in the prerendered HTML', async ({ request }) => {
  for (const url of ['/contact', '/nl/contact']) {
    const html = await (await request.get(url)).text()
    expect(html, url).toMatch(/<img src="\/about\.jpg" alt="Robbe Saelens teaching equestrian sports"/)
    expect(html, url).toMatch(/<img src="\/horse\.jpg" alt="Robbe Saelens show jumping at an equestrian competition"/)
    expect(html, url).not.toContain('<canvas')
    // The text cards stay articles, with their entrance
    expect(html.match(/<article class="[^"]*\bhero-in about-card about-card--text\b/g) ?? [], url).toHaveLength(2)
  }
})
