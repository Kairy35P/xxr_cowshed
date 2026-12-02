
import { openDB } from 'idb'

const dbPromise = openDB('XXR-Cowshed-Images', 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('images')) {
      db.createObjectStore('images')
    }
  },
})

export async function saveImage(id, image) {
  const db = await dbPromise
  await db.put('images', image, id)
}

export async function getImage(id) {
  const db = await dbPromise
  return await db.get('images', id)
}

export async function deleteImage(id) {
  const db = await dbPromise
  await db.delete('images', id)
}

export async function getAllImages() {
  const db = await dbPromise
  return await db.getAll('images')
}


export async function clearAllImages() {
  const db = await dbPromise
  await db.clear('images')
}

export async function getAllImageEntries() {
  const db = await dbPromise
  const tx = db.transaction('images', 'readonly')

  const keys = await tx.store.getAllKeys()
  const values = await tx.store.getAll()

  return keys.map((id, index) => ({
    id,
    image: values[index],
  }))
}