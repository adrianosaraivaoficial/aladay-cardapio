import { defineConfig } from '@playwright/test';
import fs from 'node:fs';
const executablePath = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].find(p => fs.existsSync(p));
export default defineConfig({
  outputDir: 'test-results-demo', testDir: './tests/e2e', testMatch: 'demo.spec.ts', workers: 1, timeout: 30000,
  use: { baseURL: 'http://127.0.0.1:32201', headless: true, screenshot: 'only-on-failure', trace: 'retain-on-failure', launchOptions: { executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] } },
  webServer: { command: 'npx vite preview --host 127.0.0.1 --port 32201 --strictPort', url: 'http://127.0.0.1:32201/demo', reuseExistingServer: false },
});
