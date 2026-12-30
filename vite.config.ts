import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const versao = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })

export default defineConfig({
  define: { __VERSAO__: JSON.stringify(versao) },
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,webp,woff2,png,svg}'], cleanupOutdatedCaches: true, clientsClaim: true },
      manifest: {
        id: './',
        name: 'Frequência Nikka',
        short_name: 'Nikka',
        description: 'Baralho Cigano: estudo visual das 36 cartas e suas combinações',
        lang: 'pt-BR',
        display: 'standalone',
        start_url: './',
        theme_color: '#2b0f1e',
        background_color: '#2b0f1e',
        icons: [
          { src: 'lua-pintada-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'lua-pintada-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'lua-pintada-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
})
