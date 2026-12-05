import { base44 } from '@/api/base44Client'
import * as local from './library.js'

// The character and model library Hologram Studio uses inside AR Studio.
// It reads the app's 3D Library (Asset3D records), so characters uploaded there
// show up here, and models added from the studio go into the 3D Library too.
// If the 3D Library can't be reached, models are kept on this device instead.

const MODEL_TYPES = ['glb', 'gltf', 'obj', 'fbx']
const CLOUD = 'cloud:'

function extOf(name) {
  return (name.split('?')[0].split('.').pop() || '').toLowerCase()
}

export async function listAssets() {
  const [cloud, device] = await Promise.all([
    base44.entities.Asset3D.list('-created_date').catch(() => []),
    local.listAssets().catch(() => []),
  ])
  const fromCloud = (cloud || [])
    .filter((a) => a.file_url && MODEL_TYPES.includes(a.file_type))
    .map((a) => ({
      id: CLOUD + a.id,
      name: a.name,
      kind: a.category === 'characters' ? 'character' : 'model',
      fileName: `${a.name}.${a.file_type}`,
    }))
  const fromDevice = device.map((a) => ({ ...a, name: `${a.name} (this device)` }))
  return [...fromCloud, ...fromDevice]
}

// Returns { source, fileName } where source is a web address or a Blob.
export async function getAsset(id) {
  if (id.startsWith(CLOUD)) {
    const rows = await base44.entities.Asset3D.filter({ id: id.slice(CLOUD.length) }).catch(() => [])
    const a = rows?.[0]
    return a?.file_url ? { source: a.file_url, fileName: `${a.name}.${a.file_type}` } : null
  }
  const a = await local.getAsset(id)
  return a ? { source: a.blob, fileName: a.fileName } : null
}

export async function addAsset(file, { name, kind }) {
  const type = extOf(file.name)
  if (MODEL_TYPES.includes(type)) {
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file })
      const row = await base44.entities.Asset3D.create({
        name,
        file_url,
        file_type: type,
        category: kind === 'character' ? 'characters' : 'products',
        tags: ['hologram'],
        file_size: file.size,
      })
      return { id: CLOUD + row.id, name, kind, savedTo: '3D Library' }
    } catch {
      // fall through to this device
    }
  }
  // .stl files (not a 3D Library type) and offline uploads stay on this device.
  const a = await local.addAsset(file, { name, kind })
  return { ...a, savedTo: 'this device' }
}

export async function removeAsset(id) {
  if (id.startsWith(CLOUD)) await base44.entities.Asset3D.delete(id.slice(CLOUD.length))
  else await local.removeAsset(id)
}
