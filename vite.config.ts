import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// 기본 빌드: 홈 화면에 설치하고 오프라인으로 쓰는 앱(dist)
// single 모드: 파일 하나로 열어 보는 미리보기(dist-single)
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    publicDir: single ? false : 'public',
    build: { outDir: single ? 'dist-single' : 'dist' },
    plugins: [
      react(),
      single
        ? viteSingleFile()
        : VitePWA({
            registerType: 'autoUpdate',
            injectRegister: 'auto',
            includeAssets: ['apple-touch-icon.png'],
            manifest: {
              name: '한글 따라 쓰기',
              short_name: '한글 쓰기',
              description: '손가락으로 따라 쓰며 배우는 한글',
              lang: 'ko',
              display: 'standalone',
              start_url: './',
              scope: './',
              background_color: '#ffd447',
              theme_color: '#ffd447',
              icons: [
                { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
              ],
            },
          }),
    ],
  }
})
