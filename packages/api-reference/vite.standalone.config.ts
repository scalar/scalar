import { resolve } from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js'

import { hasModuleSideEffects } from '../../tooling/scripts/vite-lib-config.ts'
import packageJson from './package.json' with { type: 'json' }
import { licenseBanner, parserNotice } from './standalone-license-banners.ts'

const { version } = packageJson

export default defineConfig({
  define: {
    'process.env.NODE_ENV': '"production"',
    'PACKAGE_VERSION': `"${version}"`,
    // The reference renders API descriptions. Composition is a workspace-store API, and
    // the single-file UMD build would inline the composer and its JSONPath and regex engines.
    'SCALAR_DISABLE_OPENAPI_OVERLAY_COMPOSITION': 'true',
    // Stamp this version onto bundled sub-packages (e.g. @scalar/blocks) whose
    // own PACKAGE_VERSION is already baked into their prebuilt dist. Without this
    // the request-snippet User-Agent would report the block library's version
    // (e.g. Scalar/0.0.0) instead of the API reference version shipped here.
    'OVERRIDE_PACKAGE_VERSION': `"${version}"`,
  },
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, './src'),
      '@test': resolve(import.meta.dirname, './test'),
    },
    dedupe: ['vue'],
  },
  plugins: [
    vue(),
    tailwindcss(),
    // Tag the single injected <style> with a known id so the runtime can detach
    // it on `destroy()`. Without this, the global styles linger in <head> after
    // SPA-style navigation (Turbo Drive, htmx). Keep the id in sync with
    // `STANDALONE_STYLE_ID` in `src/standalone/lib/html-api.ts`.
    //
    // `useStrictCSP` makes the injected <style> read its nonce from a
    // `<meta property="csp-nonce">` tag, so the bundle's CSS can be served under a strict
    // Content Security Policy. See the `nonce` option in @scalar/client-side-rendering.
    cssInjectedByJsPlugin({ attributes: { id: 'scalar-style' }, useStrictCSP: true }),
  ],
  build: {
    emptyOutDir: false,
    outDir: 'dist/browser',
    cssCodeSplit: false,
    // Ship linked source maps (external `.map` + a `//# sourceMappingURL=` comment)
    // so consumers can debug config errors against readable source. Browsers only
    // fetch the map when devtools is open and downstream bundlers strip the link, so
    // this does not affect production page weight.
    sourcemap: true,
    lib: {
      entry: ['src/standalone.ts'],
      name: '@scalar/api-reference',
      formats: ['umd'],
    },
    rolldownOptions: {
      // Externalize only `radix-vue/namespaced`. It is used by ScalarMenu, which leaks in
      // through @scalar/api-client but is never mounted in the standalone API reference.
      // Keep `radix-vue` itself bundled: the API client date picker renders its components.
      external: ['radix-vue/namespaced', /^@scalar\/openapi-parser/],
      // Keep Zod configuration before schema construction while dropping
      // unreachable code paths (matches the default library build).
      treeshake: {
        moduleSideEffects: hasModuleSideEffects,
      },
      output: {
        entryFileNames: '[name].js',
        // Prepend the license banner through Rolldown (not vite-plugin-banner) so the
        // source map stays aligned: Rolldown accounts for the banner in the map,
        // whereas vite-plugin-banner rewrites the file after the map is emitted.
        banner: licenseBanner + parserNotice,
        // Keep the `/*!` license banner through minification. Vite defaults oxc to
        // `legalComments: 'none'`, which would otherwise strip it.
        comments: { legal: true },
        globals: {
          'radix-vue/namespaced': '{}',
        },
      },
    },
  },
})
