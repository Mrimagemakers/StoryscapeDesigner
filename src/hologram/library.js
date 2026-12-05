// Character and model library kept on this device (IndexedDB), so PenGame
// characters, products and client models are uploaded once and reused in any job.

const DB = 'storyscape-hologram'
const STORE = 'assets'

function open() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('This browser cannot keep a model library.'))
      return
    }
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run(mode, fn) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    tx.oncomplete = () => {
      db.close()
      resolve(req?.result)
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error)
    }
  })
}

// kind: 'character' or 'model'
export async function addAsset(file, { name, kind = 'model' } = {}) {
  const asset = {
    id: `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: name || file.name.replace(/\.[^.]+$/, ''),
    fileName: file.name,
    kind,
    size: file.size,
    addedAt: new Date().toISOString(),
    blob: file,
  }
  await run('readwrite', (s) => s.put(asset))
  return asset
}

export async function listAssets() {
  const all = (await run('readonly', (s) => s.getAll())) || []
  return all
    .map(({ blob, ...meta }) => meta) // eslint-disable-line no-unused-vars
    .sort((a, b) => (a.addedAt < b.addedAt ? 1 : -1))
}

export async function getAsset(id) {
  return run('readonly', (s) => s.get(id))
}

export async function renameAsset(id, name) {
  const asset = await getAsset(id)
  if (!asset) return
  await run('readwrite', (s) => s.put({ ...asset, name }))
}

export async function removeAsset(id) {
  await run('readwrite', (s) => s.delete(id))
}
