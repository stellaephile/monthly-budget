import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) },
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-180.png'],
      manifest: {
        name: 'Shreem',
        short_name: 'Shreem',
        description: 'See where your money went each month. Data stays on your phone.',
        theme_color: '#F4F7F4',
        background_color: '#F4F7F4',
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
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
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
