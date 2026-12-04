import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Three pages: the film (/), the skills workshop (/skills/) and the CV (/cv/).
export default defineConfig({
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        film: resolve(__dirname, 'index.html'),
        skills: resolve(__dirname, 'skills/index.html'),
        cv: resolve(__dirname, 'cv/index.html'),
      },
    },
  },
});
