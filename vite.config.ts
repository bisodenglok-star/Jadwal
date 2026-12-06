import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        id: '/',
        name: 'Absensi Pekanan Tim',
        short_name: 'Absen Tim',
        description: 'Jadwal absensi bergilir 6 anggota',
        theme_color: '#059669',
        background_color: '#ecfdf5',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/api/icon?size=192',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/api/icon?size=512',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      }
    })
  ]
});
