/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import svgr from 'vite-plugin-svgr';

export default defineConfig({
  plugins: [
    react(),
    // Íconos, glifos, logo y casa se importan como componentes: `import Casa from './casa.svg?react'`
    svgr({
      exclude: ['**/assets/v3/**'],
      svgrOptions: { svgo: false, titleProp: true },
    }),
    // Íconos 3D del kit v3: cada SVG trae degradados con id propio; prefixIds los vuelve únicos por
    // archivo para que no choquen cuando varios íconos se pintan en la misma pantalla.
    svgr({
      include: ['**/assets/v3/**/*.svg?react'],
      svgrOptions: {
        plugins: ['@svgr/plugin-svgo', '@svgr/plugin-jsx'],
        ref: true,
        svgo: true,
        svgoConfig: {
          plugins: [
            {
              name: 'preset-default',
              params: { overrides: { removeViewBox: false, cleanupIds: false } },
            },
            'prefixIds',
          ],
        },
      },
    }),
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
