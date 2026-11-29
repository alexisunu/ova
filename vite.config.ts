import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Ova',
        short_name: 'Ova',
        description: 'Aprende vocabulario en inglés con tarjetas y repaso diario',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f7f7f9',
        theme_color: '#f7f7f9',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Todo el build (incluida la fuente Jost) queda en caché: la app carga sin conexión.
        globPatterns: ['**/*.{js,css,html,svg,woff2}'], // el plugin añade el manifest y sus íconos
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        // Supabase y la Edge Function no se cachean: necesitan internet.
      },
    }),
  ],
  define: {
    // Versión de package.json, visible en Ajustes.
    __APP_VERSION__: JSON.stringify(version),
  },
})
