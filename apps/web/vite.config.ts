import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

const src = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': src('./src'),
      // The shared contracts are consumed as source, so web needs no library build step.
      '@upskill/contracts': src('../../libs/contracts/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    // In development the API is on another port; this keeps the browser same-origin, so no CORS dance.
    proxy: {
      '/api': { target: process.env.VITE_API_PROXY ?? 'http://localhost:4400', changeOrigin: true },
    },
  },
  build: { sourcemap: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
  },
});
