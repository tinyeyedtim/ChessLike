import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: [process.env.SIM ? 'tools/*.' + process.env.SIM + '.ts' : 'tests/*.test.ts'], exclude: ['tests/browser/**', 'node_modules/**'], maxWorkers: 8, testTimeout: 60000 } });
