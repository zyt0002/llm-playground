import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'local-math-fonts',
      enforce: 'pre',
      transform(css, id) {
        if (id.endsWith('katex.min.css')) {
          // Serve only WOFF2 faces to modern browsers and embed those same fonts in the portable edition.
          return css.replace(/(format\("woff2"\)),url\([^}]+/g, '$1')
        }
      },
    },
  ],
  base: './',
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 950 },
})
