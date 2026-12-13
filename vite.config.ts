import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// base './' so the built files work from any folder or host path
export default defineConfig({
  base: './',
  plugins: [preact()],
});
