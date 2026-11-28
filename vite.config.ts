import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Production builds are served from GitHub Pages at /shinjii-hq/.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/shinjii-hq/' : '/',
  plugins: [react()],
}));
