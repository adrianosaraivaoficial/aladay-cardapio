import {createRoot} from 'react-dom/client';
import './index.css';

// Select before mounting operational effects or importing their services.
const demoRoute = /^\/demo(?:\/|$)/i.test(window.location.pathname);
async function start() {
  const App = demoRoute
    ? (await import('./demo/DemoApp')).default
    : (await import('./App')).default;
  if (!demoRoute) {
    const { installSessionFetch } = await import('./utils/sessionFetch');
    installSessionFetch();
  }
  createRoot(document.getElementById('root')!).render(<App />);
}
void start();
