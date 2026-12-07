import { resolve } from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

import { tailwindShadowRootDefaults } from './tailwind-shadow-root-defaults.ts'
import standalone from './vite.standalone.config.ts'

/** Reuse the standalone bundle settings, keeping all CSS inside the custom element. */
export default defineConfig({
  ...standalone,
  publicDir: false,
  plugins: [
    vue({ customElement: true }),
    tailwindcss(),
    tailwindShadowRootDefaults(resolve(import.meta.dirname, 'src/style.css')),
  ],
  build: {
    ...standalone.build,
    outDir: 'dist/webComponent',
    // Keep stale artifacts out of this bundle's dedicated output directory.
    emptyOutDir: true,
    sourcemap: false,
    lib: {
      entry: 'src/webComponent/component.ts',
      name: 'ScalarApiReferenceElement',
      formats: ['iife'],
    },
  },
})
