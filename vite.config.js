import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/search': 'http://127.0.0.1:3037' },
  },
  preview: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/search': 'http://127.0.0.1:3037' },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-runtime', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 20 },
            { name: 'three-core', test: /node_modules[\\/]three[\\/]/, priority: 12 },
            { name: 'postprocessing', test: /node_modules[\\/]postprocessing[\\/]/, priority: 11 },
            { name: 'three-fiber', test: /node_modules[\\/]@react-three[\\/]/, priority: 10 },
            { name: 'motion', test: /node_modules[\\/](gsap|lenis)[\\/]/, priority: 8 },
          ],
        },
      },
    },
  },
});
