// Builds dist/habits-theme.zip – a Trilium export archive (!!!meta.json format 2) holding the
// theme note with its #appTheme / #appThemeBase labels and the font notes with their
// #customResourceProvider labels. Import it with right-click → Import into note.
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { zip } from './lib/zip.mjs'
import { pkg, themeNotes } from './theme.mjs'

const EXTENSIONS = { 'text/css': 'css', 'text/plain': 'txt', 'application/javascript;env=frontend': 'js' }

/** Stable 12-character note ids, so every build of the same version is identical. */
const noteId = (key) => 'hab' + createHash('sha256').update(key).digest('base64url').replace(/[-_]/g, 'x').slice(0, 9)

const files = []

function toMeta(spec, dirPath, parentPath, position) {
  const id = noteId(spec.key)
  const notePath = [...parentPath, id]
  const meta = {
    isClone: false,
    noteId: id,
    notePath,
    title: spec.title,
    notePosition: position,
    prefix: null,
    isExpanded: spec.key === 'root',
    type: spec.type,
    mime: spec.mime,
    // #habitsTheme lets `npm run push` find and update an imported copy.
    attributes: [...spec.attributes, { type: 'label', name: 'habitsTheme', value: spec.key }]
      .map((attr, index) => ({ ...attr, isInheritable: false, position: (index + 1) * 10 })),
    attachments: [],
  }
  const hasContent = Buffer.isBuffer(spec.content) ? spec.content.length > 0 : spec.content !== ''
  if (hasContent || !spec.children?.length) {
    const extension = EXTENSIONS[spec.mime]
    meta.dataFileName = spec.type === 'file' || !extension || spec.title.endsWith(`.${extension}`) ? spec.title : `${spec.title}.${extension}`
    files.push({ name: dirPath + meta.dataFileName, data: Buffer.isBuffer(spec.content) ? spec.content : Buffer.from(spec.content, 'utf8') })
  }
  if (spec.children?.length) {
    meta.dirFileName = spec.title
    // Trilium creates a folder-only note from its directory entry.
    files.push({ name: `${dirPath}${spec.title}/`, data: Buffer.alloc(0) })
    meta.children = spec.children.map((child, index) => toMeta(child, `${dirPath}${spec.title}/`, notePath, (index + 1) * 10))
  }
  return meta
}

const root = toMeta(themeNotes(), '', [], 10)
const meta = { formatVersion: 2, appVersion: `habits-theme-${pkg.version}`, files: [root] }
const archive = zip([{ name: '!!!meta.json', data: Buffer.from(JSON.stringify(meta, null, 2)) }, ...files])

const out = new URL('../dist/', import.meta.url)
mkdirSync(out, { recursive: true })
writeFileSync(new URL('habits-theme.zip', out), archive)
writeFileSync(new URL('habits-dark.css', out), themeNotes().children[0].content)
console.log(`dist/habits-theme.zip (${(archive.length / 1024).toFixed(0)} KiB, ${files.length} files)`)
