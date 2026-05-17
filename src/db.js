const DB_NAME = 'tomato_db'
const DB_VERSION = 1

let _db = null

export function openDB() {
  if (_db) return Promise.resolve(_db)
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains('sessions')) {
        const store = db.createObjectStore('sessions', { keyPath: 'id', autoIncrement: true })
        store.createIndex('at', 'at', { unique: false })
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' })
      }
    }
    req.onsuccess = () => { _db = req.result; resolve(_db) }
    req.onerror = () => reject(req.error)
  })
}

export function getSetting(db, key) {
  return new Promise((resolve, reject) => {
    const req = db.transaction('settings', 'readonly').objectStore('settings').get(key)
    req.onsuccess = () => resolve(req.result?.value)
    req.onerror = () => reject(req.error)
  })
}

export function putSetting(db, key, value) {
  return new Promise((resolve, reject) => {
    const req = db.transaction('settings', 'readwrite').objectStore('settings').put({ key, value })
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export function addSession(db, session) {
  return new Promise((resolve, reject) => {
    const req = db.transaction('sessions', 'readwrite').objectStore('sessions').add(session)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export function getSessionsSince(db, sinceMs) {
  return new Promise((resolve, reject) => {
    const idx = db.transaction('sessions', 'readonly').objectStore('sessions').index('at')
    const req = idx.getAll(IDBKeyRange.lowerBound(sinceMs))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
