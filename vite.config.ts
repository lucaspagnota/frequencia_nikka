import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,webp,woff2,png,svg}'] },
      manifest: {
        name: 'Frequência Nikka',
        short_name: 'Nikka',
        description: 'Baralho Cigano: estudo visual das 36 cartas e suas combinações',
        lang: 'pt-BR',
        display: 'standalone',
        start_url: './',
        theme_color: '#2b0f1e',
        background_color: '#2b0f1e',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
})
