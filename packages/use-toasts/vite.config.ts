import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

import { createExternalsFromPackageJson, createLibEntry } from '../../tooling/scripts/vite-lib-config.ts'

const external = createExternalsFromPackageJson()
const entry = createLibEntry(['./src/index.ts'], import.meta.dirname)

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: './dist',
    minify: false,
    sourcemap: true,
    lib: {
      formats: ['es'],
      entry,
    },
    rolldownOptions: {
      external,
    },
  },
})
