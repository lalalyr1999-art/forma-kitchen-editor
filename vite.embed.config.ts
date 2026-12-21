import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    outDir: 'dist-embed',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: 'src/embed.tsx',
      name: 'FormaKitchen',
      formats: ['es', 'umd'],
      fileName: format => `forma-kitchen-editor.${format === 'es' ? 'esm' : 'umd'}.js`,
    },
  },
});
