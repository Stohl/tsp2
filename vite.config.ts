import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// base './' gör att appen fungerar oavsett under vilken sökväg den publiceras (t.ex. GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 600,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
