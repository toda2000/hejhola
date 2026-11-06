import type { Lang } from './interpreter'
export type InterpreterCard = { user: string; source: Lang; target: Lang; original: string; translation: string }

// The main vocabulary schema has exactly Swedish and Spanish columns. Store other
// language pairs separately on this device so they never enter the wrong drills.
async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('hejhola-interpreter', 1)
    open.onupgradeneeded = () => {
      open.result.createObjectStore('cards', { keyPath: ['user', 'source', 'target', 'original', 'translation'] })
        .createIndex('user', 'user')
    }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => resolve(open.result)
  })
}
export async function saveLocalCard(card: InterpreterCard) {
  const db = await database()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('cards', 'readwrite')
      tx.objectStore('cards').put(card)
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}
export async function localCards(user: string): Promise<InterpreterCard[]> {
  const db = await database()
  try {
    return await new Promise<InterpreterCard[]>((resolve, reject) => {
      const read = db.transaction('cards').objectStore('cards').index('user').getAll(user)
      read.onsuccess = () => resolve(read.result)
      read.onerror = () => reject(read.error)
    })
  } finally { db.close() }
}
