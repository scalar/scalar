import { resolve } from 'node:path'

import { defineConfig } from 'vitest/config'

import { createExternalsFromPackageJson } from '../../tooling/scripts/vite-lib-config.ts'

const external = createExternalsFromPackageJson(resolve(import.meta.dirname, 'package.json'))

export default defineConfig({
  build: {
    outDir: './dist',
    cssCodeSplit: true,
    cssMinify: false,
    minify: false,
    sourcemap: true,
    lib: {
      formats: ['es'],
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        tailwind: resolve(import.meta.dirname, 'src/tailwind.css'),
        style: resolve(import.meta.dirname, 'src/style.css'),
        'fonts/fonts': resolve(import.meta.dirname, 'src/fonts/fonts.css'),
        'plugins/halloween': resolve(import.meta.dirname, 'src/plugins/halloween.ts'),
        'plugins/hot-dog-day': resolve(import.meta.dirname, 'src/plugins/hot-dog-day.ts'),
        'plugins/pi-day': resolve(import.meta.dirname, 'src/plugins/pi-day.ts'),
        'plugins/programmers-day': resolve(import.meta.dirname, 'src/plugins/programmers-day.ts'),
        'plugins/valentines-day': resolve(import.meta.dirname, 'src/plugins/valentines-day.ts'),
        'plugins/winter-holidays': resolve(import.meta.dirname, 'src/plugins/winter-holidays.ts'),
      },
    },
    rolldownOptions: {
      treeshake: {
        moduleSideEffects: (id) => id.includes('.css'),
      },
      external,
    },
  },
  test: {
    // Vitest replaces CSS with an empty string by default, and the presets are CSS
    css: true,
  },
})
