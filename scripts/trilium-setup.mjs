// Sets up a FRESH local Trilium for theme development – never a real one.
// Start one first:
//   docker run -d --name trilium-theme-dev -p 8080:8080 triliumnext/trilium:latest
// It creates a new document with a throwaway password and writes the ETAPI
// token to .trilium-local (ignored by Git).
import { writeFileSync } from 'node:fs'

const base = process.env.TRILIUM_LOCAL_URL ?? 'http://127.0.0.1:8080'
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(base)) {
  console.error('trilium-setup: only a Trilium on this computer (127.0.0.1 / localhost) is set up.')
  process.exit(1)
}
export const password = process.env.TRILIUM_LOCAL_PASSWORD ?? 'local-theme-dev'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitForTrilium() {
  for (let attempt = 0; attempt < 90; attempt++) {
    try {
      if ((await fetch(base, { redirect: 'manual' })).status < 500) return
    } catch {
      // not up yet
    }
    await sleep(1000)
  }
  throw new Error('Trilium did not start within 90 seconds')
}

async function login() {
  const response = await fetch(`${base}/etapi/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  })
  return response.ok ? (await response.json()).authToken : null
}

await waitForTrilium()
let token = await login()
if (!token) {
  const setup = await fetch(`${base}/api/setup/new-document`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  if (!setup.ok) throw new Error(`setup failed: HTTP ${setup.status}`)
  for (let attempt = 0; attempt < 30 && !token; attempt++) {
    await fetch(`${base}/set-password`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `password1=${password}&password2=${password}`,
    })
    token = await login()
    if (!token) await sleep(1000)
  }
}
if (!token) throw new Error('could not sign in to the local Trilium (was it set up with another password?)')
writeFileSync(new URL('../.trilium-local', import.meta.url), JSON.stringify({ url: base, token }))
console.log(`trilium-setup: ready at ${base} (password: ${password})`)
