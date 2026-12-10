// Installs or updates the theme in a Trilium via ETAPI – the edit → push → Ctrl+Shift+R loop.
//   TRILIUM_URL=https://notes.example.com TRILIUM_TOKEN=… npm run push
// Notes are found again by a #habitsTheme=<key> label, so pushing twice updates in place.
import { client } from './lib/etapi.mjs'
import { themeNotes } from './theme.mjs'

const api = client()

async function findNote(key) {
  const [hit] = await api.search(`#habitsTheme="${key}"`)
  return hit ?? null
}

async function syncAttributes(noteId, wanted) {
  const note = await api.get(`/notes/${noteId}`)
  for (const attr of wanted) {
    const existing = note.attributes.find((a) => a.type === attr.type && a.name === attr.name)
    if (!existing) await api.post('/attributes', { noteId, ...attr })
    else if (existing.value !== attr.value) await api.patch(`/attributes/${existing.attributeId}`, { value: attr.value })
  }
}

async function upsert(spec, parentNoteId) {
  const attributes = [...spec.attributes, { type: 'label', name: 'habitsTheme', value: spec.key }]
  let note = await findNote(spec.key)
  const binary = Buffer.isBuffer(spec.content)
  if (!note) {
    const created = await api.post('/create-note', {
      parentNoteId,
      title: spec.title,
      type: spec.type,
      mime: spec.mime || undefined,
      content: binary ? '' : spec.content,
    })
    note = created.note
    console.log(`+ ${spec.title}`)
  } else {
    console.log(`~ ${spec.title}`)
  }
  if (binary) await api.put(`/notes/${note.noteId}/content`, spec.content, 'application/octet-stream')
  else if (spec.content) await api.put(`/notes/${note.noteId}/content`, spec.content, 'text/plain')
  await syncAttributes(note.noteId, attributes)
  for (const child of spec.children ?? []) await upsert(child, note.noteId)
  return note
}

const parent = process.env.TRILIUM_PARENT_NOTE ?? 'root'
await upsert(themeNotes(), parent)
console.log(`\nDone. In Trilium: Options → Appearance → Theme → "Habits Dark", then Ctrl+Shift+R after later pushes.`)
