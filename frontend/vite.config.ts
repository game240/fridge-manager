import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: true },
      workbox: {
        importScripts: ['/push-events.js'],
        globIgnores: ['**/ocr-*.js', '**/worker-entry-*.js', '**/ocr-runtime/*.wasm'],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/(?:ocr|worker-entry)-[^/]+\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'ocr-runtime',
              expiration: { maxEntries: 6, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /\/ocr-runtime\/[^/]+\.wasm$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'ocr-wasm',
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern:
              /^https:\/\/(?:paddle-model-ecology\.bj\.bcebos\.com\/paddlex\/official_inference_model\/.*|huggingface\.co\/LunarOilRig\/paddleocr-onnx\/resolve\/e6fe11fd12923086bb6f7e7742891920ff77a208\/.*|[^/]+\.cdn\.hf\.co\/.*)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'ocr-models',
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
      manifest: {
        name: '공용 냉장고 반출입 관리 체계',
        short_name: '공용 냉장고',
        theme_color: '#0f172a',
        background_color: '#f4f7f5',
        lang: 'ko',
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          ocr: ['@paddleocr/paddleocr-js'],
        },
        assetFileNames: (assetInfo) =>
          assetInfo.name?.endsWith('.wasm')
            ? 'ocr-runtime/[name][extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
});
