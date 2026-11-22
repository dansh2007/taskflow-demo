<script setup>
import { ref, onMounted } from 'vue';

import AppTabbar from '../components/AppTabbar.vue';
import { getDatabase } from '../services/database';

// Статистика IndexedDB
const taskCount = ref(0);
const projectCount = ref(0);
const lastSavedAt = ref(null);

const loading = ref(true);
const error = ref('');

// Інформація про базу
const databaseName = 'taskflow-db';
const databaseVersion = ref(1);

// Завантаження статистики з IndexedDB
async function loadStatistics() {
  loading.value = true;
  error.value = '';

  try {
    const db = await getDatabase();

    databaseVersion.value = db.version;

    const tx = db.transaction(
      ['tasks', 'projects', 'metadata'],
      'readonly'
    );

    const [
      savedTasks,
      savedProjects,
      savedTime,
    ] = await Promise.all([
      tx.objectStore('tasks').count(),
      tx.objectStore('projects').count(),
      tx.objectStore('metadata').get('lastSavedAt'),
    ]);

    await tx.done;

    taskCount.value = savedTasks;
    projectCount.value = savedProjects;
    lastSavedAt.value = savedTime ?? null;

  } catch (err) {
    console.error(
      'TaskFlow: помилка читання статистики:',
      err
    );

    error.value =
      'Не вдалося отримати статистику IndexedDB.';

  } finally {
    loading.value = false;
  }
}

// Форматування дати
function formatDate(value) {
  if (!value) {
    return 'Ще немає збережень';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Дата недоступна';
  }

  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
}

// Завантажуємо дані при відкритті сторінки
onMounted(() => {
  loadStatistics();
});
</script>

<template>
  <f7-page name="settings" class="tf3-page">
    <f7-navbar title="Налаштування" />

    <div class="tf3-container">

      <!-- Заголовок -->
      <section class="tf3-hero">
        <div class="tf3-eyebrow">
          TASKFLOW / SETTINGS
        </div>

        <h1>Налаштування застосунку</h1>

        <p>
          Інформація про локальну базу даних
          IndexedDB та збережені записи.
        </p>
      </section>

      <!-- Статистика IndexedDB -->
      <section class="tf7-settings-panel">

        <h2>Статистика IndexedDB</h2>

        <p class="tf7-settings-description">
          Дані отримуються безпосередньо
          з локальної бази браузера.
        </p>

        <!-- Завантаження -->
        <p
          v-if="loading"
          class="tf7-settings-loading"
          role="status"
        >
          Завантаження статистики...
        </p>

        <!-- Помилка -->
        <p
          v-else-if="error"
          class="tf7-settings-error"
          role="alert"
        >
          {{ error }}
        </p>

        <!-- Статистика -->
        <div
          v-else
          class="tf7-settings-grid"
        >

          <!-- Кількість завдань -->
          <div class="tf7-settings-card">
            <span class="tf7-settings-label">
              Збережені завдання
            </span>

            <strong class="tf7-settings-value">
              {{ taskCount }}
            </strong>
          </div>

          <!-- Кількість проєктів -->
          <div class="tf7-settings-card">
            <span class="tf7-settings-label">
              Збережені проєкти
            </span>

            <strong class="tf7-settings-value">
              {{ projectCount }}
            </strong>
          </div>

        </div>

        <!-- Оновлення статистики -->
        <button
          type="button"
          class="tf7-settings-button"
          :disabled="loading"
          @click="loadStatistics"
        >
          Оновити статистику
        </button>

      </section>

      <!-- Інформація про базу -->
      <section class="tf7-settings-panel">

        <h2>Інформація про базу даних</h2>

        <div class="tf7-settings-info">

          <div class="tf7-settings-row">
            <span>Назва бази</span>
            <strong>{{ databaseName }}</strong>
          </div>

          <div class="tf7-settings-row">
            <span>Версія бази</span>
            <strong>{{ databaseVersion }}</strong>
          </div>

          <div class="tf7-settings-row">
            <span>Сховище завдань</span>
            <strong>tasks</strong>
          </div>

          <div class="tf7-settings-row">
            <span>Сховище проєктів</span>
            <strong>projects</strong>
          </div>

          <div class="tf7-settings-row">
            <span>Службові дані</span>
            <strong>metadata</strong>
          </div>

          <div class="tf7-settings-row">
            <span>Останнє збереження</span>

            <strong>
              {{ formatDate(lastSavedAt) }}
            </strong>
          </div>

        </div>
      </section>

      <!-- Інформація про зберігання -->
      <section class="tf7-settings-panel">

        <h2>Локальне збереження</h2>

        <p class="tf7-settings-description">
          Завдання та проєкти зберігаються
          в IndexedDB цього браузера.
        </p>

        <p class="tf7-settings-description">
          Дані залишаються після перезавантаження
          сторінки та повторного відкриття
          застосунку.
        </p>

        <p class="tf7-settings-description">
          Дані не синхронізуються автоматично
          між різними пристроями.
        </p>

      </section>

    </div>

    <AppTabbar active="settings" />
  </f7-page>
</template>

<style scoped>
.tf7-settings-panel {
  margin-top: 22px;
  padding: 22px;

  border: 1px solid #355b79;
  border-radius: 14px;

  background: #142a42;
  color: #edf4ff;
}

.tf7-settings-panel h2 {
  margin: 0 0 12px;

  color: #ffffff;
  font-size: 20px;
}

.tf7-settings-description {
  margin: 10px 0;

  color: #b8c9db;
  font-size: 14px;
  line-height: 1.6;
}

.tf7-settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  gap: 14px;
  margin-top: 20px;
}

.tf7-settings-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  gap: 10px;
  padding: 22px 14px;

  border: 1px solid #355b79;
  border-radius: 12px;

  background: #1a3652;
}

.tf7-settings-label {
  color: #b8c9db;
  font-size: 14px;
  text-align: center;
}

.tf7-settings-value {
  color: #ffffff;
  font-size: 36px;
  font-weight: 700;
}

.tf7-settings-button {
  width: 100%;
  margin-top: 20px;

  padding: 13px 18px;

  border: 1px solid #4b789b;
  border-radius: 10px;

  background: #176e9a;
  color: #ffffff;

  font-size: 14px;
  font-weight: 600;

  cursor: pointer;
}

.tf7-settings-button:hover {
  background: #2088b8;
}

.tf7-settings-button:disabled {
  opacity: 0.6;
  cursor: wait;
}

.tf7-settings-info {
  display: flex;
  flex-direction: column;
}

.tf7-settings-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;

  gap: 10px;
  padding: 13px 0;

  border-bottom: 1px solid #35516d;
  font-size: 14px;
}

.tf7-settings-row:last-child {
  border-bottom: none;
}

.tf7-settings-row span {
  color: #b8c9db;
}

.tf7-settings-row strong {
  color: #ffffff;
  overflow-wrap: anywhere;
}

.tf7-settings-loading {
  color: #b8c9db;
}

.tf7-settings-error {
  color: #ffb8bf;
}

/* Адаптація для телефонів */
@media (max-width: 600px) {
  .tf7-settings-panel {
    padding: 16px;
  }

  .tf7-settings-grid {
    grid-template-columns: 1fr;
  }

  .tf7-settings-value {
    font-size: 30px;
  }
}
</style>