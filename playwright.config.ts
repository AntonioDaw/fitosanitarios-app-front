import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL;
const password = process.env.E2E_PASSWORD;
const chromiumPath = process.env.E2E_CHROMIUM_PATH;

if (!baseURL || !password) {
  throw new Error('Ejecuta Playwright mediante .\\scripts\\e2e.ps1 para crear el entorno aislado.');
}

const url = new URL(baseURL);
if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || ['3000', '8000'].includes(url.port)) {
  throw new Error('E2E_BASE_URL debe señalar al puerto temporal de loopback del entorno E2E.');
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: [['line'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL,
    launchOptions: chromiumPath ? { executablePath: chromiumPath } : undefined,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
