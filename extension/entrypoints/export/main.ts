import { createApp } from 'vue';
import { logProblem } from '@/utils/problem-report';
import App from './App.vue';
import './style.css';

// oxlint-disable-next-line typescript/no-unsafe-argument -- Oxlint does not know the types of components
const app = createApp(App);
// Errors that nothing else handles. Vue would only show them in the console
app.config.errorHandler = (error: unknown): void => {
  console.error(error);
  logProblem(error);
};
app.mount('#app');
