import { openDB } from 'idb'

const DB_NAME = 'taskflow-db'
const DB_VERSION = 1

let databasePromise = null

// Відкриваємо базу даних
export function getDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(
      new Error('Цей браузер не підтримує IndexedDB.')
    )
  }

  if (!databasePromise) {
    databasePromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('tasks')) {
          db.createObjectStore('tasks', { keyPath: 'id' })
        }

        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' })
        }

        if (!db.objectStoreNames.contains('metadata')) {
          db.createObjectStore('metadata')
        }
      },
    }).catch((error) => {
      databasePromise = null
      throw error
    })
  }

  return databasePromise
}

// Читаємо всі збережені дані, включно з часом останнього запису
export async function readSnapshot() {
  const db = await getDatabase()

  const tx = db.transaction(
    ['tasks', 'projects', 'metadata'],
    'readonly'
  )

  const [
    tasks,
    projects,
    initialized,
    nextProjectId,
    lastSavedAt,
  ] = await Promise.all([
    tx.objectStore('tasks').getAll(),
    tx.objectStore('projects').getAll(),
    tx.objectStore('metadata').get('initialized'),
    tx.objectStore('metadata').get('nextProjectId'),
    tx.objectStore('metadata').get('lastSavedAt'),
  ])

  await tx.done

  return {
    tasks,
    projects,
    initialized: initialized === true,
    nextProjectId,
    lastSavedAt: lastSavedAt ?? null,
  }
}

// Атомарно зберігаємо всі дані
export async function writeSnapshot(snapshot) {
  const db = await getDatabase()

  const tx = db.transaction(
    ['tasks', 'projects', 'metadata'],
    'readwrite'
  )

  const taskStore = tx.objectStore('tasks')
  const projectStore = tx.objectStore('projects')
  const metadataStore = tx.objectStore('metadata')

  // Фіксуємо час запису
  const lastSavedAt = new Date().toISOString()

  await Promise.all([
    taskStore.clear(),
    projectStore.clear(),
  ])

  for (const task of snapshot.tasks) {
    taskStore.put(task)
  }

  for (const project of snapshot.projects) {
    projectStore.put(project)
  }

  metadataStore.put(true, 'initialized')

  metadataStore.put(
    snapshot.nextProjectId,
    'nextProjectId'
  )

  // Додаткове завдання №4
  metadataStore.put(
    lastSavedAt,
    'lastSavedAt'
  )

  await tx.done

  return lastSavedAt
}

// Додаткове завдання №3
// Видалення одного запису з IndexedDB
export async function deleteTaskFromDB(id) {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error('Некоректний ID завдання.')
  }

  const db = await getDatabase()

  const tx = db.transaction(
    'tasks',
    'readwrite'
  )

  const store = tx.objectStore('tasks')

  const existingTask = await store.get(id)

  if (!existingTask) {
    await tx.done
    return false
  }

  await store.delete(id)
  await tx.done

  return true
}