import { createApp } from 'vue';
import { createPinia } from 'pinia';

import Framework7 from 'framework7/lite-bundle';
import Framework7Vue, {
  registerComponents,
} from 'framework7-vue/bundle';

import 'framework7/css/bundle';
import './css/app.css';

import App from './App.vue';

// Підключення локального збереження IndexedDB
import { initializePersistence } from './services/persistence';

// Підключення Framework7 до Vue
Framework7.use(Framework7Vue);

// Створюємо застосунок
const app = createApp(App);

// Створюємо централізоване сховище Pinia
const pinia = createPinia();

// Підключаємо Pinia
app.use(pinia);

// Реєструємо компоненти Framework7
registerComponents(app);

// Спочатку відновлюємо дані з IndexedDB,
// а потім запускаємо інтерфейс застосунку
async function bootstrap() {
  await initializePersistence(pinia);

  app.mount('#app');
}

// Запускаємо застосунок
bootstrap().catch((error) => {
  console.error('TaskFlow: помилка запуску:', error);

  app.mount('#app');
});