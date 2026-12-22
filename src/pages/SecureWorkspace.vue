<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../services/secureApi.js';
import { useAuthStore } from '../store/auth.js';

const auth = useAuthStore();

const kind = ref('tasks');
const rows = ref([]);
const projects = ref([]);
const editing = ref(null);

const title = ref('');
const description = ref('');
const status = ref('todo');
const priority = ref('medium');
const projectId = ref(null);

const error = ref('');
const busy = ref(false);

function reset() {
  editing.value = null;
  title.value = '';
  description.value = '';
  status.value = 'todo';
  priority.value = 'medium';
  projectId.value = null;
}

async function load() {
  projects.value = await api('/projects');

  rows.value = kind.value === 'projects'
    ? projects.value
    : await api('/tasks');
}

async function run(action) {
  if (busy.value) return;

  busy.value = true;
  error.value = '';

  try {
    await action();
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}

function edit(row) {
  editing.value = row.id;
  title.value = row.title ?? row.name;
  description.value = row.description ?? '';
  status.value = row.status ?? 'todo';
  priority.value = row.priority ?? 'medium';
  projectId.value = row.projectId ?? null;
}

function save() {
  return run(async () => {
    const data = kind.value === 'projects'
      ? {
          name: title.value,
          description: description.value,
        }
      : {
          title: title.value,
          description: description.value,
          status: status.value,
          priority: priority.value,
          projectId: projectId.value,
        };

    const base = `/${kind.value}`;

    await api(
      editing.value === null
        ? base
        : `${base}/${editing.value}`,

      editing.value === null
        ? 'POST'
        : 'PUT',

      data
    );

    reset();
    await load();
  });
}

function remove(id) {
  if (!window.confirm('Видалити запис?')) return;

  return run(async () => {
    await api(`/${kind.value}/${id}`, 'DELETE');

    reset();
    await load();
  });
}

function changeKind() {
  reset();
  rows.value = [];
  return run(load);
}

function projectName(id) {
  return projects.value.find(
    project => project.id === id
  )?.name ?? 'Без проєкту';
}

onMounted(() => run(load));
</script>

<template>
  <f7-block strong>
    <h2>Особистий кабінет</h2>

    <p>
      Користувач: <strong>{{ auth.user.email }}</strong>
    </p>

    <f7-button
      fill
      :disabled="busy"
      @click="run(() => auth.logout())"
    >
      Вийти
    </f7-button>

    <p>
      <label>
        Розділ

        <select
          v-model="kind"
          :disabled="busy"
          @change="changeKind"
        >
          <option value="tasks">Завдання</option>
          <option value="projects">Проєкти</option>
        </select>
      </label>
    </p>

    <form @submit.prevent="save">
      <fieldset :disabled="busy">
        <p>
          <label>
            Назва

            <input
              v-model="title"
              required
              :maxlength="kind === 'projects' ? 100 : 150"
            >
          </label>
        </p>

        <p>
          <label>
            Опис

            <textarea
              v-model="description"
              maxlength="2000"
            />
          </label>
        </p>

        <template v-if="kind === 'tasks'">
          <p>
            <label>
              Статус

              <select v-model="status">
                <option value="todo">Нове</option>
                <option value="in_progress">У процесі</option>
                <option value="done">Виконано</option>
              </select>
            </label>
          </p>

          <p>
            <label>
              Пріоритет

              <select v-model="priority">
                <option value="low">Низький</option>
                <option value="medium">Середній</option>
                <option value="high">Високий</option>
              </select>
            </label>
          </p>

          <p>
            <label>
              Проєкт

              <select v-model="projectId">
                <option :value="null">Без проєкту</option>

                <option
                  v-for="project in projects"
                  :key="project.id"
                  :value="project.id"
                >
                  {{ project.name }}
                </option>
              </select>
            </label>
          </p>
        </template>

        <button
          class="button button-fill"
          type="submit"
        >
          {{
            editing === null
              ? 'Створити'
              : 'Зберегти'
          }}
        </button>

        <button
          class="button"
          type="button"
          @click="reset"
        >
          Скасувати
        </button>
      </fieldset>
    </form>

    <p v-if="error" role="alert" class="error">
      {{ error }}
    </p>

    <p v-if="busy">Завантаження...</p>

    <p v-if="!rows.length && !busy">
      Немає записів
    </p>
  </f7-block>

  <f7-block>
    <div
      v-for="row in rows"
      :key="row.id"
      class="record"
    >
      <h3>{{ row.title ?? row.name }}</h3>

      <p>{{ row.description }}</p>

      <p v-if="kind === 'tasks'">
        {{ row.status }} /
        {{ row.priority }} /
        {{ projectName(row.projectId) }}
      </p>

      <f7-button
        outline
        :disabled="busy"
        @click="edit(row)"
      >
        Редагувати
      </f7-button>

      <f7-button
        outline
        color="red"
        :disabled="busy"
        @click="remove(row.id)"
      >
        Видалити
      </f7-button>
    </div>
  </f7-block>
</template>

<style scoped>
input,
select,
textarea {
  display: block;
  width: 100%;
  padding: 12px;
  margin-top: 6px;
  border: 1px solid #999;
  border-radius: 6px;
  box-sizing: border-box;
}

textarea {
  min-height: 70px;
}

fieldset {
  border: none;
  padding: 0;
}

.record {
  border: 1px solid #999;
  border-radius: 10px;
  padding: 15px;
  margin-bottom: 12px;
}

.record .button {
  margin-top: 8px;
}

.error {
  color: #d32f2f;
  font-weight: 500;
}
</style>