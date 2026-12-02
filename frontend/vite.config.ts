/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import svgr from 'vite-plugin-svgr';

export default defineConfig({
  plugins: [
    react(),
    // Íconos, glifos, logo y casa se importan como componentes: `import Casa from './casa.svg?react'`
    svgr({ svgrOptions: { svgo: false, titleProp: true } }),
  ],
  server: {
    // En desarrollo, /api va al backend local (en Docker lo hace nginx).
    proxy: { '/api': 'http://localhost:8000' },
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
