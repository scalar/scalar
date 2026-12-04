import { copyFile, mkdir, rm } from 'node:fs/promises'

import { HALLOWEEN_PLUGIN_URL } from '../src/halloween-theme'

const target = new URL(`../dist${HALLOWEEN_PLUGIN_URL}`, import.meta.url)
const directory = new URL('.', target)

// Clear other theme modules that a previous build may have left behind.
await rm(directory, { recursive: true, force: true })
await mkdir(directory, { recursive: true })
await copyFile(new URL(import.meta.resolve('@scalar/themes/plugins/halloween')), target)
