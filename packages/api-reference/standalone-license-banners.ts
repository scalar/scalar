import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import packageJson from './package.json' with { type: 'json' }

const { name, version } = packageJson

// Opens with `/*!` (a legal comment) rather than `/**` so the oxc minifier keeps it
// when `output.comments.legal` is enabled. See the `banner`/`comments` output options.
/** Scalar product and version banner shared by both browser build formats. */
export const productBanner = String.raw`/*!
 *    _____ _________    __    ___    ____
 *   / ___// ____/   |  / /   /   |  / __ \
 *   \__ \/ /   / /| | / /   / /| | / /_/ /
 *  ___/ / /___/ ___ |/ /___/ ___ |/ _, _/
 * /____/\____/_/  |_/_____/_/  |_/_/ |_|
 *
 * ${name} ${version}
 *
 * Website: https://scalar.com
 * GitHub:  https://github.com/scalar/scalar
 * License: https://github.com/scalar/scalar/blob/main/LICENSE
**/
`

/** Full Scalar notice for scripts that can be distributed on their own. */
export const licenseBanner = `${productBanner}/*!\n${readFileSync(resolve(import.meta.dirname, 'LICENSE'), 'utf8')}*/\n`

/** Legal comment with the upstream notices for the bundled parser. */
export const parserNotice = `/*!\n${readFileSync(resolve(import.meta.dirname, 'THIRD_PARTY_NOTICES'), 'utf8')}*/\n`

/** Notices for the upstream utilities ported into the Markdown converters. */
export const markdownNotice = `/*!\n${readFileSync(resolve(import.meta.dirname, '../markdown/THIRD_PARTY_NOTICES'), 'utf8')}*/\n`
