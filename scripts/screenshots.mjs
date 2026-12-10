// Screenshots of the theme in a LOCAL Trilium (npm run trilium:start, trilium:setup, push).
// Adds a demo note, selects the theme and saves PNGs to screenshots/.
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { client } from './lib/etapi.mjs'
import { THEME_NAME } from './theme.mjs'

// Playwright is not a dependency of the theme: install it globally or with `npm i -D playwright`.
const { chromium } = createRequire(import.meta.url)('playwright')

const api = client()
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(api.url)) {
  console.error('screenshots: only runs against a local test Trilium.')
  process.exit(1)
}
const password = process.env.TRILIUM_LOCAL_PASSWORD ?? 'local-theme-dev'
const out = new URL('../screenshots/', import.meta.url)
mkdirSync(out, { recursive: true })

const demoHtml = `
<p>A calm, warm-charcoal workspace with an <a href="https://trilium.cc">amber accent</a>, Space Grotesk titles and Archivo body text – the look of the habit app, in Trilium.</p>
<h2>Today</h2>
<ul class="todo-list">
  <li><label class="todo-list__label"><input type="checkbox" checked="checked" disabled="disabled"><span class="todo-list__label__description">Morning walk – 20 min</span></label></li>
  <li><label class="todo-list__label"><input type="checkbox" checked="checked" disabled="disabled"><span class="todo-list__label__description">Read 10 pages</span></label></li>
  <li><label class="todo-list__label"><input type="checkbox" disabled="disabled"><span class="todo-list__label__description">Journal before bed</span></label></li>
</ul>
<h3>Streaks</h3>
<figure class="table"><table><thead><tr><th>Habit</th><th>Streak</th><th>Best</th></tr></thead>
<tbody><tr><td>Walk</td><td>12 days</td><td>31 days</td></tr><tr><td>Reading</td><td>5 days</td><td>18 days</td></tr><tr><td>Journal</td><td>0 days</td><td>9 days</td></tr></tbody></table></figure>
<blockquote><p>We are what we repeatedly do. Excellence, then, is not an act, but a habit.</p></blockquote>
<p>Inline <code>code</code>, <mark class="marker-yellow">highlighted text</mark>, <strong>bold</strong> and <i>italic</i>.</p>
<pre><code class="language-text-x-javascript">const streak = days.filter((day) => day.done).length
console.log(\`Streak: \${streak} days\`)</code></pre>
<aside class="admonition tip"><p>Small steps, every day.</p></aside>
`

async function ensureDemo() {
  let [demo] = await api.search('#habitsThemeDemo')
  if (!demo) {
    const folder = (await api.post('/create-note', { parentNoteId: 'root', title: 'Journal', type: 'text', content: '<p>Daily notes.</p>' })).note
    for (const title of ['Ideas', 'Reading list', 'Projects']) {
      await api.post('/create-note', { parentNoteId: folder.noteId, title, type: 'text', content: '<p></p>' })
    }
    demo = (await api.post('/create-note', { parentNoteId: folder.noteId, title: 'Habits – December', type: 'text', content: demoHtml })).note
    await api.post('/attributes', { noteId: demo.noteId, type: 'label', name: 'habitsThemeDemo', value: '' })
    await api.post('/attributes', { noteId: demo.noteId, type: 'label', name: 'iconClass', value: 'bx bx-calendar-check' })
  } else {
    await api.put(`/notes/${demo.noteId}/content`, demoHtml, 'text/plain')
  }
  return demo.noteId
}

const demoId = await ensureDemo()
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(process.env.SCALE ?? 1) })
const page = await context.newPage()
page.on('pageerror', (error) => console.warn('page error:', error.message))

await page.goto(`${api.url}/login`)
await page.fill('input[name="password"]', password)
await Promise.all([page.waitForNavigation(), page.click('button[type="submit"]')])
await page.waitForSelector('#root-widget', { timeout: 60000 })

// Select the theme the way Options → Appearance does.
const themeValue = await page.evaluate(async (name) => {
  const csrf = window.glob?.csrfToken
  const headers = { 'x-csrf-token': csrf, 'trilium-component-id': 'theme-shot' }
  const themes = await (await fetch('api/options/user-themes', { headers })).json()
  const theme = themes.find((t) => t.title === name)
  if (!theme) throw new Error(`theme "${name}" not found: ${JSON.stringify(themes)}`)
  await fetch(`api/options/theme/${encodeURIComponent(theme.val)}`, { method: 'PUT', headers })
  return theme.val
}, THEME_NAME)
console.log(`theme option = ${themeValue}`)

// A fresh load with the note in the URL makes it the active tab.
await page.goto(`${api.url}/#root/${demoId}`)
await page.reload()
await page.locator('.ck-content h2', { hasText: 'Today' }).filter({ visible: true }).first().waitFor({ timeout: 60000 })
await page.waitForTimeout(2500)
await page.screenshot({ path: new URL('note.png', out).pathname })

// A dialog: "Jump to note"
await page.locator('.ck-content h2', { hasText: 'Today' }).filter({ visible: true }).first().click()
await page.keyboard.press('Control+KeyJ')
await page.waitForSelector('.modal.show', { timeout: 10000 }).catch(() => {})
await page.keyboard.type('hab')
await page.waitForTimeout(1500)
await page.screenshot({ path: new URL('dialog.png', out).pathname })
await page.keyboard.press('Escape')

// Options → Appearance
await page.goto(`${api.url}/#root/_hidden/_options/_optionsAppearance`)
await page.reload()
await page.waitForTimeout(2500)
await page.screenshot({ path: new URL('options.png', out).pathname })

const fonts = await page.evaluate(async () => {
  await document.fonts.ready
  return [...document.fonts].filter((f) => f.family.includes('Habits')).map((f) => `${f.family} ${f.style} ${f.weight}: ${f.status}`)
})
console.log(fonts.join('\n'))
await browser.close()
console.log(`saved to ${out.pathname}`)
