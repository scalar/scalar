import { copyFile, mkdir, rm } from 'node:fs/promises'

import { seasonalThemePluginSlugs } from '../src/seasonal-theme'

const directory = new URL('../dist/scalar/themes/', import.meta.url)

// Remove modules left behind when a celebration is taken out of the rotation.
await rm(directory, { recursive: true, force: true })
await mkdir(directory, { recursive: true })

await Promise.all(
  seasonalThemePluginSlugs.map((slug) =>
    copyFile(new URL(import.meta.resolve(`@scalar/themes/plugins/${slug}`)), new URL(`${slug}.js`, directory)),
  ),
)
