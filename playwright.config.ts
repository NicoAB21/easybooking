import { defineConfig } from '@playwright/test';

const PORT = 3200;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['json', { outputFile: 'docs/executions/e2e-results.json' }], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'fr-FR',
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
  },
  webServer: {
    // Base en mémoire : chaque exécution part de zéro.
    command: `node --import tsx src/server.ts`,
    env: { PORT: String(PORT), DB_FILE: ':memory:' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
