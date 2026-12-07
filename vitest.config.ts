import { defineConfig } from 'vitest/config';

// Un « projet » Vitest par type de test : chaque suite se lance et s'exporte séparément.
// Délai de 20 s : chaque test d'API fait plusieurs hachages bcrypt (coût 10), lents sur une machine chargée.
export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      { test: { name: 'integration', include: ['tests/integration/**/*.test.ts'], testTimeout: 20_000 } },
      { test: { name: 'security', include: ['tests/security/**/*.test.ts'], testTimeout: 20_000 } },
      // Perf : un seul fichier à la fois pour ne pas fausser les mesures.
      { test: { name: 'perf', include: ['tests/perf/**/*.test.ts'], testTimeout: 60_000, fileParallelism: false } },
    ],
    coverage: { provider: 'v8', include: ['src/**'], exclude: ['src/server.ts'], reporter: ['text', 'html', 'json-summary'], reportsDirectory: 'docs/executions/coverage' },
  },
});
