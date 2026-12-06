import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-180.png'],
      manifest: {
        name: 'Monthly Budget',
        short_name: 'Budget',
        description: 'See where your money went each month. Data stays on your phone.',
        theme_color: '#ffd84a',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg}'],
        globIgnores: ['**/tess/**', '**/*.wasm'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\.(wasm|gz)$/.test(url.pathname) || url.pathname.includes('/tess/') || /duckdb.*worker/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'engines', expiration: { maxEntries: 30 } }
          }
        ]
      }
    })
  ],
  worker: { format: 'es' },
  build: { target: 'es2020', chunkSizeWarningLimit: 1200 }
})
