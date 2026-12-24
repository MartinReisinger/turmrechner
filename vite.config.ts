import { search } from './src/i18n/search.ts'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'homepage-copy',
      transformIndexHtml(html) {
        return html
          .replaceAll('{{title}}', search.de.title)
          .replaceAll('{{description}}', search.de.description)
          .replaceAll('{{englishDescription}}', search.en.description)
      },
    },
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Turmrechner',
        short_name: 'Turmrechner',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        background_color: '#090a0c',
        theme_color: '#090a0c',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        globIgnores: ['runtime/**'],
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: 'index.html',
        ignoreURLParametersMatching: [/^v$/, /^utm_/, /^fbclid$/],
        cleanupOutdatedCaches: true,
        skipWaiting: false,
        clientsClaim: false,
      },
    }),
  ],
})
