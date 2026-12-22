<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../store/auth.js';

const auth = useAuthStore();

const mode = ref('login');
const email = ref('');
const password = ref('');
const error = ref('');
const busy = ref(false);

async function submit() {
  error.value = '';
  busy.value = true;

  try {
    await auth.authenticate(
      mode.value,
      email.value,
      password.value
    );
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
    password.value = '';
  }
}
</script>

<template>
  <f7-block-title>
    {{ mode === 'login' ? 'Вхід' : 'Реєстрація' }}
  </f7-block-title>

  <f7-block strong>
    <form @submit.prevent="submit">
      <p>
        <label>
          Електронна пошта

          <input
            v-model="email"
            type="email"
            autocomplete="email"
            required
            maxlength="254"
            placeholder="Введіть email"
          >
        </label>
      </p>

      <p>
        <label>
          Пароль

          <input
            v-model="password"
            type="password"
            :autocomplete="
              mode === 'login'
                ? 'current-password'
                : 'new-password'
            "
            required
            minlength="12"
            maxlength="128"
            placeholder="Мінімум 12 символів"
          >
        </label>
      </p>

      <p v-if="error" role="alert" class="auth-error">
        {{ error }}
      </p>

      <button
        class="button button-fill"
        :disabled="busy"
        type="submit"
      >
        {{
          busy
            ? 'Зачекайте...'
            : mode === 'login'
              ? 'Увійти'
              : 'Створити акаунт'
        }}
      </button>
    </form>

    <f7-button
      :disabled="busy"
      @click="
        mode = mode === 'login' ? 'register' : 'login';
        error = '';
        password = '';
      "
    >
      {{
        mode === 'login'
          ? 'Реєстрація'
          : 'Вже маю акаунт'
      }}
    </f7-button>
  </f7-block>
</template>

<style scoped>
input {
  display: block;
  width: 100%;
  border: 1px solid #999;
  padding: 12px;
  margin-top: 6px;
  border-radius: 6px;
  box-sizing: border-box;
}

.auth-error {
  color: #d32f2f;
  font-weight: 500;
}

button {
  margin-top: 16px;
}
</style>