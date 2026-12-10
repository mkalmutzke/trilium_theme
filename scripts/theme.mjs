// The theme as a list of Trilium notes – shared by `push` (ETAPI) and `build` (import zip).
import { readdirSync, readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
export const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'))

export const THEME_NAME = 'Habits Dark'
/** The folder under /custom/ the font notes are served from (see src/habits-dark.css). */
export const FONT_PATH = 'fonts/habits'

export function themeNotes() {
  const css = readFileSync(new URL('src/habits-dark.css', root), 'utf8')
  const fonts = readdirSync(new URL('fonts/', root))
    .filter((name) => name.endsWith('.woff2'))
    .sort()
    .map((name) => ({
      key: `font:${name}`,
      title: name,
      type: 'file',
      mime: 'font/woff2',
      content: readFileSync(new URL(`fonts/${name}`, root)),
      attributes: [
        { type: 'label', name: 'customResourceProvider', value: `${FONT_PATH}/${name}` },
        { type: 'label', name: 'originalFileName', value: name },
      ],
    }))
  const licenses = readdirSync(new URL('fonts/', root))
    .filter((name) => name.startsWith('OFL-'))
    .sort()
    .map((name) => ({
      key: `license:${name}`,
      title: name,
      type: 'code',
      mime: 'text/plain',
      content: readFileSync(new URL(`fonts/${name}`, root), 'utf8'),
      attributes: [],
    }))

  return {
    key: 'root',
    title: 'Habits Theme',
    type: 'book',
    mime: '',
    content: '',
    attributes: [{ type: 'label', name: 'iconClass', value: 'bx bx-palette' }],
    children: [
      {
        key: 'css',
        title: THEME_NAME,
        type: 'code',
        mime: 'text/css',
        content: css,
        attributes: [
          { type: 'label', name: 'appTheme', value: THEME_NAME },
          { type: 'label', name: 'appThemeBase', value: 'next-dark' },
          { type: 'label', name: 'iconClass', value: 'bx bxs-color' },
        ],
      },
      {
        key: 'breadcrumbs',
        title: 'Breadcrumbs',
        type: 'code',
        mime: 'application/javascript;env=frontend',
        content: readFileSync(new URL('src/breadcrumbs.js', root), 'utf8'),
        attributes: [
          { type: 'label', name: 'widget', value: '' },
          { type: 'label', name: 'position', value: 'top' },
          { type: 'label', name: 'iconClass', value: 'bx bx-dots-horizontal-rounded' },
        ],
      },
      {
        key: 'blur',
        title: 'Blur mode',
        type: 'code',
        mime: 'application/javascript;env=frontend',
        content: readFileSync(new URL('src/blur-mode.js', root), 'utf8'),
        attributes: [
          { type: 'label', name: 'run', value: 'frontendStartup' },
          { type: 'label', name: 'blurStrength', value: '8' },
          { type: 'label', name: 'blurShortcut', value: 'ctrl+alt+b' },
          { type: 'label', name: 'iconClass', value: 'bx bx-low-vision' },
        ],
      },
      {
        key: 'fonts',
        title: 'Fonts',
        type: 'book',
        mime: '',
        content: '',
        attributes: [{ type: 'label', name: 'iconClass', value: 'bx bx-font-family' }],
        children: [...fonts, ...licenses],
      },
    ],
  }
}
