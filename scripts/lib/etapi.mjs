// Tiny ETAPI client (Trilium's external REST API) – no dependencies.
// Connection comes from TRILIUM_URL + TRILIUM_TOKEN, or from the
// .trilium-local file written by `npm run trilium:setup`.
import { existsSync, readFileSync } from 'node:fs'

const localFile = new URL('../../.trilium-local', import.meta.url)

export function connection() {
  if (process.env.TRILIUM_URL && process.env.TRILIUM_TOKEN) {
    return { url: process.env.TRILIUM_URL.replace(/\/$/, ''), token: process.env.TRILIUM_TOKEN }
  }
  if (existsSync(localFile)) return JSON.parse(readFileSync(localFile, 'utf8'))
  throw new Error('No Trilium configured: set TRILIUM_URL and TRILIUM_TOKEN (Options → ETAPI), or run `npm run trilium:setup` for a local test instance.')
}

export function client({ url, token } = connection()) {
  async function call(method, path, body, contentType = 'application/json') {
    const response = await fetch(`${url}/etapi${path}`, {
      method,
      headers: { Authorization: token, ...(body !== undefined ? { 'Content-Type': contentType } : {}) },
      body: body === undefined ? undefined : contentType === 'application/json' ? JSON.stringify(body) : body,
    })
    if (!response.ok) throw new Error(`${method} ${path}: HTTP ${response.status} ${await response.text()}`)
    const type = response.headers.get('content-type') ?? ''
    return type.includes('json') ? response.json() : response.text()
  }

  return {
    url,
    get: (path) => call('GET', path),
    post: (path, body, type) => call('POST', path, body, type),
    put: (path, body, type) => call('PUT', path, body, type),
    patch: (path, body) => call('PATCH', path, body),
    delete: (path) => call('DELETE', path),
    search: async (query) => (await call('GET', `/notes?search=${encodeURIComponent(query)}`)).results,
  }
}
