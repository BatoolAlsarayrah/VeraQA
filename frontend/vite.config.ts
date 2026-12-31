import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const mock = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_MODE === 'mock';

  return {
    // The mock worker is served and built only in mock mode, so live builds carry no mock code.
    plugins: [react(), tailwindcss(), mock && msw({ mode: 'worker-only' })],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    // Only the tests read API.md, which is shared with the backend at the repo root, outside
    // frontend/; the dev server keeps Vite's default allow list.
        server: mode === 'test'
      ? { fs: { allow: ['..'] } }
      : {
          proxy: !mock && loadEnv(mode, process.cwd(), 'VITE_').VITE_PROXY_TARGET
            ? {
                '/api/': {
                  target: loadEnv(mode, process.cwd(), 'VITE_').VITE_PROXY_TARGET,
                  changeOrigin: true,
                },
              }
            : {},
        },
    test: {
      env: { VITE_API_MODE: 'mock' },
      environment: 'jsdom',
      setupFiles: ['./vitest.setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      // Page tests render the whole app through the router and mock server; with every worker busy
      // they can pass Vitest's 5s default.
      testTimeout: 20_000,
      // Vitest empties every CSS import by default; the PDF reads its colors from tokens.css.
      css: { include: [/tokens\.css/] },
      maxWorkers: 2,
      restoreMocks: true,
      unstubGlobals: true,
    },
  };
});
