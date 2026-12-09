import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

/**
 * The chat window, interaction by interaction: suggestion chips, follow-ups,
 * clear, close (button, Escape, outside click), links, language, the fallback
 * when the AI is down, and the layout on small screens. The AI is faked.
 */

type Turn = { role: string; content: string }
type Sent = { messages: Turn[]; lang: string }

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

/** Fakes the AI worker; returns every request body it got. */
async function fakeAi(
  page: Page,
  answer: (body: Sent, n: number) => { status: number; json: unknown } = defaultAnswer,
) {
  const sent: Sent[] = []
  await page.route('https://chat.invalid/chat', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    const body = route.request().postDataJSON() as Sent
    sent.push(body)
    const { status, json } = answer(body, sent.length)
    await route.fulfill({ status, json, headers: CORS })
  })
  return sent
}

function defaultAnswer(body: Sent, n: number) {
  const q = body.messages.at(-1)!.content
  return {
    status: 200,
    json: { reply: `Answer ${n} to ${q}`, suggestions: [`Follow-up ${n}a`, `Follow-up ${n}b`] },
  }
}

async function setup(page: Page) {
  const errors: string[] = []
  await page.addInitScript(() => sessionStorage.setItem('intro-seen', '1'))
  await page.route(/^https?:\/\/(?!localhost[:/]|chat\.invalid)/, (r) => r.abort())
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

const fab = (page: Page) => page.locator('.chatbot-fab')
const chatWindow = (page: Page) => page.locator('.chatbot-window')
const chip = (page: Page, name: string) => page.locator('.chat-chip', { hasText: name })

async function openChat(page: Page, path = '/') {
  await page.goto(path)
  await expect(page.locator('#main-content')).toBeVisible()
  await fab(page).click()
  await expect(chatWindow(page)).toBeVisible()
  // The welcome line types in first.
  await waitForAnswer(page, 1)
}

/** Waits for `count` bot messages (the thinking row looks like one while it runs, so not that). */
async function waitForAnswer(page: Page, count: number) {
  await expect(page.locator('.chat-typing')).toHaveCount(0)
  await expect(page.locator('.msg--bot')).toHaveCount(count)
}

test('a starter chip asks its question and keeps the chat open', async ({ page }) => {
  const errors = await setup(page)
  const sent = await fakeAi(page)
  await openChat(page)

  await chip(page, 'Skills').click()
  await expect(chatWindow(page)).toBeVisible()
  await expect(page.locator('.msg--user')).toHaveText(['Skills'])
  await waitForAnswer(page, 2)
  await expect(chatWindow(page)).toBeVisible()
  expect(sent).toHaveLength(1)
  expect(sent[0]!.messages.at(-1)).toEqual({ role: 'user', content: 'Skills' })
  expect(errors).toEqual([])
})

test('follow-up chips ask the next question with the whole conversation', async ({ page }) => {
  await setup(page)
  const sent = await fakeAi(page)
  await openChat(page)

  await chip(page, 'Projects').click()
  await waitForAnswer(page, 2)
  // The starter chips make way for the follow-ups of the answer.
  await expect(page.locator('.chat-chip')).toHaveText(['Follow-up 1a', 'Follow-up 1b'])

  await chip(page, 'Follow-up 1b').click()
  await expect(chatWindow(page)).toBeVisible()
  await waitForAnswer(page, 3)
  await expect(page.locator('.chat-chip')).toHaveText(['Follow-up 2a', 'Follow-up 2b'])
  expect(sent[1]!.messages.map((m) => m.role)).toEqual(['assistant', 'user', 'assistant', 'user'])
  expect(sent[1]!.messages.at(-1)!.content).toBe('Follow-up 1b')
})

for (const [path, lang, label, asked] of [
  ['/', 'en', 'Suggested questions', 'What does he build?'],
  ['/nl', 'nl', 'Voorgestelde vragen', 'Wat bouwt hij?'],
] as const) {
  test(`follow-ups: a labelled group under the answer, out of the log, sent by click or keyboard (${path})`, async ({
    page,
  }) => {
    await setup(page)
    const word = lang === 'nl' ? 'Vraag' : 'Question'
    const sent = await fakeAi(page, (_body, n) => ({
      status: 200,
      json: {
        reply: `Answer ${n}`,
        suggestions: [`${word} ${n}a?`, `${word} ${n}b?`, `${word} ${n}c?`],
      },
    }))
    await openChat(page, path)
    await page.locator('#chat-input').fill(asked)
    await page.locator('#chat-input').press('Enter')
    await waitForAnswer(page, 2)

    // Three chips, in the page's language, as a labelled group after the conversation
    const group = page.getByRole('group', { name: label })
    await expect(group.getByRole('button')).toHaveText([
      `${word} 1a?`,
      `${word} 1b?`,
      `${word} 1c?`,
    ])
    const log = page.getByRole('log')
    await expect(log.locator('.msg--bot').last()).toContainText('Answer 1')
    await expect(log.locator('.chat-chip')).toHaveCount(0)
    await expect(page.locator('.chat-typing')).toHaveCount(0)

    // A click sends its question, with the conversation, in the page's language
    await group.getByRole('button', { name: `${word} 1b?` }).click()
    await expect(page.locator('.msg--user').last()).toHaveText(`${word} 1b?`)
    await waitForAnswer(page, 3)
    expect(sent[1]!.messages.at(-1)).toEqual({ role: 'user', content: `${word} 1b?` })
    expect(sent[1]!.lang).toBe(lang)
    await expect(group.getByRole('button')).toHaveText([
      `${word} 2a?`,
      `${word} 2b?`,
      `${word} 2c?`,
    ])

    // From the keyboard: Shift+Tab from the input reaches the last chip, Enter sends it
    await page.locator('#chat-input').focus()
    await page.keyboard.press('Shift+Tab')
    await expect(group.getByRole('button').last()).toBeFocused()
    await page.keyboard.press('Enter')
    await waitForAnswer(page, 4)
    expect(sent[2]!.messages.at(-1)!.content).toBe(`${word} 2c?`)
    // ...and Space, on the first
    await page.locator('#chat-input').focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(group.getByRole('button').first()).toBeFocused()
    await page.keyboard.press('Space')
    await waitForAnswer(page, 5)
    expect(sent[3]!.messages.at(-1)!.content).toBe(`${word} 3a?`)
    expect(sent).toHaveLength(4)
  })
}

test('follow-ups leave out what was asked, each once, and make way while the visitor types', async ({
  page,
}) => {
  await setup(page)
  await fakeAi(page, () => ({
    status: 200,
    json: {
      reply: 'Exulta, Scan2Talk and more.',
      suggestions: ['Which projects?', 'What is Sift?', 'what is  sift', 'which projects'],
    },
  }))
  await openChat(page)
  await page.locator('#chat-input').fill('Which projects?')
  await page.locator('#chat-input').press('Enter')
  await waitForAnswer(page, 2)
  await expect(page.locator('.chat-chip')).toHaveText(['What is Sift?'])

  // Gone at the first key, back when the field is empty again
  await page.locator('#chat-input').pressSequentially('Wh')
  await expect(page.locator('.chat-chip')).toHaveCount(0)
  await page.locator('#chat-input').fill('')
  await expect(page.locator('.chat-chip')).toHaveText(['What is Sift?'])
})

for (const [path, starter, offered, next, answer] of [
  [
    '/',
    'Skills',
    ['Which projects did he build?', 'Which tools did he build?', 'Where has he worked?'],
    ['Which tools did he build?', 'Which technologies does he know?', 'How can I contact him?'],
    'Robbe has built 5 featured projects',
  ],
  [
    '/nl',
    'Vaardigheden',
    ['Welke projecten maakte hij?', 'Welke tools maakte hij?', 'Waar heeft hij gewerkt?'],
    ['Welke tools maakte hij?', 'Welke technologieën kent hij?', 'Hoe kan ik hem bereiken?'],
    'Robbe bouwde onder meer deze vijf projecten',
  ],
] as const) {
  test(`without the AI, built-in answers offer their own follow-ups (${path})`, async ({
    page,
  }) => {
    await setup(page)
    await page.route('https://chat.invalid/chat', (r) => r.abort())
    await openChat(page, path)
    await chip(page, starter).click()
    await waitForAnswer(page, 2)
    await expect(page.getByRole('group').getByRole('button')).toHaveText([...offered])

    // A follow-up gets its built-in answer, and offers the next ones
    await chip(page, offered[0]).click()
    await waitForAnswer(page, 3)
    await expect(page.locator('.msg--bot').last()).toContainText(answer)
    await expect(page.locator('.chat-chip')).toHaveText([...next])
  })
}

for (const lang of ['en', 'nl'] as const) {
  test(`without the AI, every built-in follow-up question finds its own answer (${lang})`, async ({
    page,
  }) => {
    const { chat } = JSON.parse(
      readFileSync(new URL(`../src/locales/${lang}.json`, import.meta.url), 'utf8'),
    )
    await setup(page)
    await page.route('https://chat.invalid/chat', (r) => r.abort())
    await openChat(page, lang === 'nl' ? '/nl' : '/')
    // chat.ask.<topic> is answered by chat.<topic>: by the keywords, not the fallback
    for (const [i, [topic, question]] of (
      Object.entries(chat.ask) as [string, string][]
    ).entries()) {
      await page.locator('#chat-input').fill(question)
      await page.locator('#chat-input').press('Enter')
      await waitForAnswer(page, i + 2)
      await expect(page.locator('.msg--bot').last(), question).toContainText(
        (chat[topic] as string).slice(0, 30),
      )
    }
  })
}

test('without the AI, a keyword counts only at the start of a word ("which" is no greeting)', async ({
  page,
}) => {
  await setup(page)
  await page.route('https://chat.invalid/chat', (r) => r.abort())
  await openChat(page)
  for (const [i, [question, answer]] of [
    ['Which projects?', 'Robbe has built 5 featured projects'],
    ['How many commits?', "I'm not sure about that"],
    ['Hi!', 'Hi there!'],
  ].entries()) {
    await page.locator('#chat-input').fill(question)
    await page.locator('#chat-input').press('Enter')
    await waitForAnswer(page, i + 2)
    await expect(page.locator('.msg--bot').last(), question).toContainText(answer)
  }
})

test('an answer without follow-ups shows no chips', async ({ page }) => {
  await setup(page)
  await fakeAi(page, () => ({ status: 200, json: { reply: 'Just this.', suggestions: [] } }))
  await openChat(page)
  await chip(page, 'Contact').click()
  await waitForAnswer(page, 2)
  await expect(page.locator('.chat-chip')).toHaveCount(0)
})

for (const [path, thinking, answered] of [
  ['/', 'Thinking', 'Answered in'],
  ['/nl', 'Nadenken', 'Beantwoord in'],
]) {
  test(`one question at a time: a second one waits, the typed text is kept (${path})`, async ({
    page,
  }) => {
    await setup(page)
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    const sent: Sent[] = []
    await page.route('https://chat.invalid/chat', async (route) => {
      if (route.request().method() === 'OPTIONS')
        return route.fulfill({ status: 204, headers: CORS })
      sent.push(route.request().postDataJSON() as Sent)
      await gate
      await route.fulfill({
        status: 200,
        json: { reply: 'Slow answer', suggestions: [] },
        headers: CORS,
      })
    })
    await openChat(page, path)

    await page.locator('#chat-input').fill('First question')
    await page.locator('#chat-input').press('Enter')
    // The thinking line: pulsing dots, the label and a running timer
    const typing = page.locator('.chat-typing')
    await expect(typing).toBeVisible()
    await expect(typing.locator('[data-status="working"] [data-active]')).toHaveText(thinking)
    await expect(typing.locator('.tabular-nums')).toHaveText(/^\d+\.\ds$/)
    await page.locator('#chat-input').fill('Second question')
    await page.locator('#chat-input').press('Enter')
    await expect(page.locator('.chat-send')).toBeDisabled()
    await expect(page.locator('#chat-input')).toHaveValue('Second question')

    release()
    await waitForAnswer(page, 2)
    // ...done: the answer opens with a check and the time it took
    const answer = page.locator('.msg--bot').last()
    await expect(answer).toContainText('Slow answer')
    await expect(answer.locator('[data-status="done"] [data-active]')).toHaveText(answered)
    expect(sent).toHaveLength(1)
    await expect(page.locator('.chat-send')).toBeEnabled()
  })
}

test('clear starts over without closing', async ({ page }) => {
  await setup(page)
  await fakeAi(page)
  await openChat(page)
  await chip(page, 'Education').click()
  await waitForAnswer(page, 2)

  await page.getByRole('button', { name: 'Clear chat' }).click()
  await expect(chatWindow(page)).toBeVisible()
  await expect(page.locator('.msg--user')).toHaveCount(0)
  await expect(page.locator('.msg--bot')).toHaveCount(1)
  await expect(chip(page, 'Skills')).toBeVisible()
})

test('closes with the close button, the chat button, Escape and an outside click', async ({
  page,
}) => {
  await setup(page)
  await fakeAi(page)
  await openChat(page)

  // Clicking inside (on a message, the header) keeps it open.
  await page.locator('.msg--bot').first().click()
  await page.locator('.chat-title').click()
  await expect(chatWindow(page)).toBeVisible()

  await chatWindow(page).getByRole('button', { name: 'Close AI chat' }).click()
  await expect(chatWindow(page)).toBeHidden()

  await fab(page).click()
  await expect(chatWindow(page)).toBeVisible()
  await fab(page).click()
  await expect(chatWindow(page)).toBeHidden()

  await fab(page).click()
  await page.locator('#chat-input').press('Escape')
  await expect(chatWindow(page)).toBeHidden()
  await expect(fab(page)).toBeFocused()

  await fab(page).click()
  await expect(chatWindow(page)).toBeVisible()
  await page.locator('h1').first().click()
  await expect(chatWindow(page)).toBeHidden()
})

test('the conversation survives closing and moving to another page', async ({ page }) => {
  await setup(page)
  await fakeAi(page)
  await openChat(page)
  await chip(page, 'Experience').click()
  await waitForAnswer(page, 2)

  await page.keyboard.press('Escape')
  await page.locator('#main-content a[href="/projects"]').first().click()
  await expect(page).toHaveURL(/\/projects$/)
  await fab(page).click()
  await expect(page.locator('.msg--user')).toHaveText(['Experience'])
  await expect(page.locator('.msg--bot')).toHaveCount(2)
})

test('the privacy link in the AI notice opens the privacy page in the current language', async ({
  page,
}) => {
  await setup(page)
  await fakeAi(page)
  await openChat(page, '/nl')
  await page.locator('.chat-notice-link').click()
  await expect(page).toHaveURL(/\/nl\/privacy$/)
  await expect(chatWindow(page)).toBeHidden()
})

test('in Dutch: Dutch chips, and the AI is asked to answer in Dutch', async ({ page }) => {
  await setup(page)
  const sent = await fakeAi(page)
  await openChat(page, '/nl')
  await expect(page.locator('.chat-chip').first()).toHaveText('Vaardigheden')
  await page.locator('.chat-chip').first().click()
  await waitForAnswer(page, 2)
  expect(sent[0]!.lang).toBe('nl')
})

test('when the AI is rate-limited it says so and answers from the built-in replies', async ({
  page,
}) => {
  await setup(page)
  const sent = await fakeAi(page, () => ({ status: 429, json: { error: 'rate_limited' } }))
  await openChat(page)
  await expect(page.locator('.chat-sub')).toContainText('Llama 3.3')

  await chip(page, 'Skills').click()
  await waitForAnswer(page, 2)
  await expect(page.locator('.chat-status')).toHaveClass(/is-off/)
  const reply = await page.locator('.msg--bot').last().innerText()
  expect(reply.length).toBeGreaterThan(20)

  // Paused: the next question doesn't hit the worker again.
  await page.locator('#chat-input').fill('And projects?')
  await page.locator('#chat-input').press('Enter')
  await waitForAnswer(page, 3)
  expect(sent).toHaveLength(1)
})

for (const path of ['/', '/nl']) {
  test(`without the AI every built-in answer works (${path})`, async ({ page }) => {
    const errors = await setup(page)
    page.on(
      'console',
      (m) => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && errors.push(m.text()),
    )
    await page.route('https://chat.invalid/chat', (r) => r.abort())
    await openChat(page, path)
    const starters = await page.locator('.chat-chip').allInnerTexts()
    expect(starters).toHaveLength(5)
    // Every topic, plus help and an unknown question (the fallback).
    for (const [i, q] of [...starters, 'help', 'xyzzy plugh'].entries()) {
      await page.locator('#chat-input').fill(q)
      await page.locator('#chat-input').press('Enter')
      await waitForAnswer(page, i + 2)
      await expect(chatWindow(page)).toBeVisible()
      const reply = await page.locator('.msg--bot').last().innerText()
      expect(reply.length, q).toBeGreaterThan(10)
      expect(reply, q).not.toMatch(/\bchat\.[a-z]/)
    }
    await expect(page.locator('.msg--bot').nth(4)).toContainText('robbe.saelens@telenet.be')
    expect(errors).toEqual([])
  })
}

for (const [path, question, url] of [
  ['/', 'Does he contribute to drupal.org?', 'robbesaelens.github.io/drupal'],
  ['/nl', 'Drupal-bijdragen?', 'robbesaelens.github.io/nl/drupal'],
]) {
  test(`without the AI, Drupal contributions get their own answer, pointing at the page (${path})`, async ({
    page,
  }) => {
    await setup(page)
    await page.route('https://chat.invalid/chat', (r) => r.abort())
    await openChat(page, path)
    await page.locator('#chat-input').fill(question)
    await page.locator('#chat-input').press('Enter')
    await waitForAnswer(page, 2)
    await expect(page.locator('.msg--bot').last()).toContainText(url)
  })
}

// Tally Stal took over Stable Manager's page: its earlier names still find it
for (const [path, questions, answer] of [
  [
    '/',
    ['Tally Stal', 'Stable Manager', 'stal manager', 'stable costs'],
    'Tally Stal is a private app',
  ],
  [
    '/nl',
    ['Tally Stal', 'Stable Manager', 'stal manager', 'stalkosten'],
    'Tally Stal is een privé-app',
  ],
] as const) {
  test(`without the AI, Tally Stal is found by its name and its earlier ones (${path})`, async ({
    page,
  }) => {
    await setup(page)
    await page.route('https://chat.invalid/chat', (r) => r.abort())
    await openChat(page, path)
    for (const [i, q] of questions.entries()) {
      await page.locator('#chat-input').fill(q)
      await page.locator('#chat-input').press('Enter')
      await waitForAnswer(page, i + 2)
      await expect(page.locator('.msg--bot').last()).toContainText(answer)
    }
  })
}

for (const [path, questions, answer] of [
  ['/', ['Dustboard', 'my roomba'], 'Dustboard is an open-source'],
  ['/nl', ['Dustboard', 'mijn robotstofzuiger'], 'Dustboard is een open-source'],
] as const) {
  test(`without the AI, Dustboard is found by its name and by what it is for (${path})`, async ({
    page,
  }) => {
    await setup(page)
    await page.route('https://chat.invalid/chat', (r) => r.abort())
    await openChat(page, path)
    for (const [i, q] of questions.entries()) {
      await page.locator('#chat-input').fill(q)
      await page.locator('#chat-input').press('Enter')
      await waitForAnswer(page, i + 2)
      await expect(page.locator('.msg--bot').last()).toContainText(answer)
    }
  })
}

for (const [path, question] of [
  ['/', 'What is Sift?'],
  ['/nl', 'Wat is Sift?'],
]) {
  test(`without the AI, the tools get their own answer (${path})`, async ({ page }) => {
    await setup(page)
    await page.route('https://chat.invalid/chat', (r) => r.abort())
    await openChat(page, path)
    // Sift, and Project Updater: a tool, not the projects. The tools have no page of
    // their own at the moment, so the answer points at nothing.
    for (const [i, q] of [question, 'project updater'].entries()) {
      await page.locator('#chat-input').fill(q)
      await page.locator('#chat-input').press('Enter')
      await waitForAnswer(page, i + 2)
      const answer = page.locator('.msg--bot').last()
      await expect(answer).toContainText('Project Updater')
      await expect(answer).toContainText('Sift')
      await expect(answer).not.toContainText('/tools')
    }
  })
}

test('AI replies are shown as text, never as HTML', async ({ page }) => {
  await setup(page)
  await fakeAi(page, () => ({
    status: 200,
    json: { reply: '<img src=x onerror="window.pwned=1">hi', suggestions: ['<b>x</b>'] },
  }))
  await openChat(page)
  await chip(page, 'Skills').click()
  await waitForAnswer(page, 2)
  await expect(page.locator('.msg--bot').last()).toContainText('<img src=x')
  expect(await page.evaluate(() => (window as unknown as { pwned?: number }).pwned)).toBeUndefined()
  await expect(page.locator('.chat-chip')).toHaveText(['<b>x</b>'])
})

test('the open chat fits the screen and nothing covers the input', async ({ page }) => {
  await setup(page)
  await fakeAi(page)
  await openChat(page)
  for (let i = 0; i < 4; i++) {
    await page
      .locator('#chat-input')
      .fill(`Question ${i} with a fairly long text to make the conversation grow`)
    await page.locator('#chat-input').press('Enter')
    await waitForAnswer(page, i + 2)
  }
  const view = page.viewportSize()!
  const box = (await chatWindow(page).boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(view.width + 1)
  expect(box.y + box.height).toBeLessThanOrEqual(view.height + 1)

  // The send button is clickable: not under the chat button or off screen.
  const send = (await page.locator('.chat-send').boundingBox())!
  const hit = await page.evaluate(
    ([x, y]) =>
      document.elementFromPoint(x!, y!)?.closest('.chat-send, .chatbot-fab')?.className ?? null,
    [send.x + send.width / 2, send.y + send.height / 2],
  )
  expect(hit).toContain('chat-send')
  // Scrolled down to the last answer and its follow-up chips.
  await expect(page.locator('.msg--bot').last()).toBeInViewport()
  await expect(page.locator('.chat-chip').last()).toBeInViewport({ ratio: 1 })
})
