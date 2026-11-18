import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@neertrace/shared': path.resolve(__dirname, 'shared/index.ts')
    }
  },
  test: {
    include: ['tests/**/*.test.ts', '../tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 20000
  }
});
