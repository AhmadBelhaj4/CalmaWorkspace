import { defineConfig } from '@playwright/test';

const runTs =
  process.env.PW_RUN_TS ||
  new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 35000,
  reporter: [
    ['list'],
    ['json', { outputFile: `reports/e2e-results-${runTs}.json` }],
  ],
  use: {
    baseURL: 'http://localhost:5176',
    trace: 'retain-on-failure',
    screenshot: { mode: 'only-on-failure', fullPage: true },
    launchOptions: {
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    },
  },
  webServer: {
    command: 'npx vite --port 5176 --strictPort',
    url: 'http://localhost:5176',
    reuseExistingServer: true,
    timeout: 30000,
  },
  projects: [
    {
      name: 'desktop',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'tablet',
      use: { viewport: { width: 768, height: 1024 } },
    },
    {
      name: 'mobile',
      use: { viewport: { width: 360, height: 740 } },
    },
  ],
});
