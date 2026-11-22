import { reactive } from 'vue'
import { useTasksStore } from '../store/tasks'
import { useProjectsStore } from '../store/projects'
import { readSnapshot, writeSnapshot } from './database'

// Стан локального збереження
export const persistenceState = reactive({
  status: 'loading',
  error: '',
  canRetry: false,
  lastSavedAt: null,
})

let taskStore = null
let projectStore = null

let enabled = false
let writing = false
let revision = 0
let savedRevision = 0
let lastRequestedSnapshot = ''
let scheduled = false

// Отримуємо поточні дані з Pinia
function makeSnapshot() {
  return JSON.parse(JSON.stringify({
    tasks: taskStore.tasks,
    projects: projectStore.projects,
    nextProjectId: projectStore.nextProjectId,
  }))
}

// Автоматично записуємо зміни в IndexedDB
async function flushChanges() {
  if (!enabled || writing) return

  writing = true

  try {
    while (savedRevision < revision) {
      const targetRevision = revision
      const snapshot = makeSnapshot()

      try {
        // Записуємо дані та отримуємо час збереження
        const savedAt = await writeSnapshot(snapshot)

        savedRevision = targetRevision

        // Оновлюємо час останнього успішного запису
        persistenceState.lastSavedAt = new Date(savedAt)

      } catch (error) {
        console.error(
          'TaskFlow: помилка збереження:',
          error
        )

        persistenceState.status = 'error'
        persistenceState.error =
          'Зміни поки що залишилися лише в пам’яті.'

        persistenceState.canRetry = true

        return
      }
    }

    persistenceState.status = 'saved'
    persistenceState.error = ''
    persistenceState.canRetry = false

  } finally {
    writing = false
  }
}

// Запит на збереження
function requestSave(force = false) {
  if (!enabled) return

  const fingerprint = JSON.stringify(makeSnapshot())

  // Не записуємо дані, якщо вони не змінилися
  if (
    !force &&
    fingerprint === lastRequestedSnapshot
  ) {
    return
  }

  lastRequestedSnapshot = fingerprint
  revision += 1

  persistenceState.status = 'saving'
  persistenceState.error = ''
  persistenceState.canRetry = false

  void flushChanges()
}

// Відстежуємо зміни Pinia
function onStoreChanged() {
  if (scheduled) return

  scheduled = true

  queueMicrotask(() => {
    scheduled = false
    requestSave()
  })
}

// Повторне збереження після помилки
export function retrySave() {
  if (
    !enabled ||
    persistenceState.status !== 'error'
  ) {
    return
  }

  requestSave(true)
}

// Ініціалізація IndexedDB
export async function initializePersistence(pinia) {
  taskStore = useTasksStore(pinia)
  projectStore = useProjectsStore(pinia)

  try {
    const snapshot = await readSnapshot()

    let savedAt = snapshot.lastSavedAt

    if (snapshot.initialized) {

      // Перевіряємо збережені дані
      if (
        !Array.isArray(snapshot.tasks) ||
        !Array.isArray(snapshot.projects)
      ) {
        throw new Error(
          'Некоректний формат локальних даних.'
        )
      }

      // Обчислюємо наступний ID проєкту
      const calculatedNextId = Math.max(
        0,
        ...snapshot.projects.map((project) => {
          const match = /^project-(\d+)$/.exec(
            String(project.id)
          )

          return match ? Number(match[1]) : 0
        }),
      ) + 1

      // Відновлюємо проєкти
      projectStore.$patch({
        projects: snapshot.projects,

        nextProjectId:
          Number.isSafeInteger(snapshot.nextProjectId) &&
          snapshot.nextProjectId >= calculatedNextId
            ? snapshot.nextProjectId
            : calculatedNextId,
      })

      // Відновлюємо завдання
      taskStore.$patch({
        tasks: snapshot.tasks,
      })

    } else {

      // Перший запуск застосунку
      savedAt = await writeSnapshot(makeSnapshot())
    }

    persistenceState.status = 'saved'

    // Відновлюємо дату й час останнього запису
    if (
      savedAt &&
      !Number.isNaN(Date.parse(savedAt))
    ) {
      persistenceState.lastSavedAt = new Date(savedAt)
    } else {
      persistenceState.lastSavedAt = null
    }

    lastRequestedSnapshot = JSON.stringify(
      makeSnapshot()
    )

    enabled = true

    // Стежимо за змінами завдань
    taskStore.$subscribe(onStoreChanged, {
      detached: true,
      flush: 'sync',
    })

    // Стежимо за змінами проєктів
    projectStore.$subscribe(onStoreChanged, {
      detached: true,
      flush: 'sync',
    })

  } catch (error) {
    console.error(
      'TaskFlow: IndexedDB недоступна:',
      error
    )

    persistenceState.status = 'error'

    persistenceState.error =
      'Не вдалося відкрити або відновити локальні дані. ' +
      'Працює лише тимчасовий стан; наявну базу не перезаписано.'

    persistenceState.canRetry = false
  }
}