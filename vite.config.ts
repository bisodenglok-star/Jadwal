import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Jadwal Absensi Tim',
        short_name: 'Absen Tim',
        description: 'Absensi bergilir pekanan 6 anggota',
        theme_color: '#10b981',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: 'https://flaticon.com',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
});
