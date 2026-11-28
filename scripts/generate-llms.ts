/**
 * Generates llms.txt, llms-free.txt, and llms-pro.txt from the OpenAPI JSON specs.
 *
 * Usage: npx tsx scripts/generate-llms.ts
 */
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const ROOT = join(import.meta.dirname, '..')

type Parameter = {
  name: string
  in: string
  required?: boolean
  description?: string
  schema?: {
    type?: string
    example?: unknown
    enum?: string[]
  }
}

type Endpoint = {
  path: string
  baseUrl: string
  summary: string
  tag: string
  proOnly: boolean
  parameters: Parameter[]
  responseHint: string
  /**
   * A "**Response:**" paragraph from the operation description, for fields agents keep misreading
   * (stablecoin supply lives at circulating.peggedUSD). The spec stays the single source.
   */
  responseNote: string
  /** Marked deprecated in the spec. Agents recommended these as current when the text docs left it out. */
  deprecated: boolean
}

/** Build a short one-line response hint from the OpenAPI response schema */
function summarizeResponse(response: any): string {
  if (!response) return ''
  const schema = response?.content?.['application/json']?.schema
  if (!schema) return ''

  if (schema.type === 'array' && schema.items?.type === 'object') {
    const keys = Object.keys(schema.items.properties ?? {})
    if (keys.length === 0) return 'Returns: array of objects'
    return `Returns: array of {${keys.join(', ')}}`
  }

  if (schema.type === 'object') {
    const keys = Object.keys(schema.properties ?? {})
    if (keys.length === 0) return 'Returns: object'
    return `Returns: {${keys.join(', ')}}`
  }

  if (schema.type === 'number' || schema.type === 'integer') {
    return 'Returns: number'
  }

  if (schema.type === 'string') {
    return 'Returns: string'
  }

  return ''
}

function loadEndpoints(filePath: string): Endpoint[] {
  const spec = JSON.parse(readFileSync(filePath, 'utf-8'))
  const endpoints: Endpoint[] = []

  for (const [path, methods] of Object.entries(spec.paths) as [string, Record<string, any>][]) {
    const get = methods.get
    if (!get) continue

    endpoints.push({
      path,
      baseUrl: (get.servers ?? methods.servers ?? spec.servers)?.[0]?.url,
      summary: get.summary ?? '',
      tag: get.tags?.[0] ?? 'other',
      proOnly: get['x-api-plan-only'] === true,
      parameters: (get.parameters ?? []).map((p: any) => ({
        name: p.name,
        in: p.in,
        required: p.required,
        description: p.description,
        schema: p.schema,
      })),
      responseHint: summarizeResponse(get.responses?.['200']),
      responseNote: (get.description ?? '').split('\n\n').find((p: string) => p.startsWith('**Response:**')) ?? '',
      deprecated: get.deprecated === true,
    })
  }

  return endpoints
}

function formatParam(p: Parameter): string {
  const req = p.required ? 'required' : 'optional'
  const type = p.schema?.type ?? 'string'
  const enumValues = p.schema?.enum ? ` (one of: ${p.schema.enum.join(', ')})` : ''
  const example = p.schema?.example != null ? ` Example: \`${p.schema.example}\`` : ''
  const desc = p.description ? ` — ${p.description}` : ''
  return `  - \`${p.name}\` (${p.in}, ${type}, ${req})${desc}${enumValues}${example}`
}

/**
 * Without this, every model tested recommended the deprecated free yields routes as current.
 * Agents also guessed the pro path on the free host, which 404s, so the notice says so.
 */
function deprecationNotice(e: Endpoint, proPath?: string): string {
  if (!proPath) {
    return '**Deprecated:** this endpoint will shut down soon.'
  }
  return `**Deprecated:** this free endpoint will shut down soon. The same data stays available with an API key at \`https://pro-api.llama.fi${proPath}\` (\`x-api-key\` header). \`${e.baseUrl}${proPath}\` does not exist (404).`
}

function formatEndpoint(e: Endpoint, proPath?: string): string {
  const lines: string[] = []
  lines.push(`### GET ${e.path}`)
  lines.push(`**Base URL:** \`${e.baseUrl}\``)
  /**
   * Agents that land on the free docs copy the free URL even when the user has a key, so paying
   * users end up rate limited on the free host. Putting the keyed URL right next to it fixes that.
   */
  if (proPath) {
    lines.push(
      `**With an API key:** \`https://pro-api.llama.fi${proPath}\` with the \`x-api-key: YOUR_API_KEY\` header`,
    )
  }
  if (e.deprecated) {
    lines.push(deprecationNotice(e, proPath))
  }
  lines.push(`${e.summary}`)

  if (e.parameters.length > 0) {
    lines.push('')
    lines.push('**Parameters:**')
    for (const p of e.parameters) {
      lines.push(formatParam(p))
    }
  }

  if (e.responseHint) {
    lines.push(`${e.responseHint}`)
  }
  if (e.responseNote) {
    lines.push(e.responseNote)
  }

  return lines.join('\n')
}

function groupByTag(endpoints: Endpoint[]): Map<string, Endpoint[]> {
  const groups = new Map<string, Endpoint[]>()
  for (const e of endpoints) {
    const tag = e.tag
    if (!groups.has(tag)) groups.set(tag, [])
    groups.get(tag)!.push(e)
  }
  return groups
}

/** Normalize tag names for display */
function formatTagName(tag: string): string {
  const map: Record<string, string> = {
    'TVL': 'TVL',
    'coins': 'Coins & Prices',
    'stablecoins': 'Stablecoins',
    'yields': 'Yields & APY',
    'volumes': 'DEX Volumes',
    'fees and revenue': 'Fees & Revenue',
    'perps': 'Perpetuals & Open Interest',
    'active users': 'Active Users',
    'Unlocks': 'Token Unlocks',
    'main page': 'Protocol Analytics',
    'token liquidity': 'Token Liquidity',
    'ETFs': 'ETFs',
    'meta': 'API Key Management',
    'narratives': 'Narratives',
    'bridges': 'Bridges',
    'DAT': 'Digital Asset Treasury',
    'Equities': 'Equities',
    'RWA': 'Real World Assets',
  }
  return map[tag] ?? tag
}

/**
 * The one auth section, shared by all three files so an agent gets the same rules from whichever it reads.
 * Paying users churned because their agents read the free docs, kept calling the free hosts (which never
 * read a key) and hit the free rate limit. Agents also read the 402 from a free host as a lapsed plan. Users call the plan "Pro", "API plan" or "pro API", so the rule keys off
 * having a key, not the plan name. Links are absolute because agents often read a saved copy of a file.
 */
const KEY_RULES = `## Have an API key? Use pro-api.llama.fi for every request

If you or your user has a DefiLlama API key, whatever the plan is called ("API plan", "Pro", "pro API"), send every request to \`https://pro-api.llama.fi/...\` with the key in the \`x-api-key\` header. That includes TVL, prices, stablecoins, yields, volumes and fees, and any fallback or secondary lookup. Use the free hosts only when there is no key.

\`\`\`
RIGHT  curl -H "x-api-key: YOUR_API_KEY" https://pro-api.llama.fi/coins/prices/current/coingecko:ethereum
WRONG  curl -H "x-api-key: YOUR_API_KEY" https://coins.llama.fi/prices/current/coingecko:ethereum   (free host: ignores the key, rate limited)
\`\`\`

- **Key:** one key unlocks every endpoint, with no add-ons or separate keys. Only where a header cannot be set (for example Google Sheets \`IMPORTDATA\`), add \`?api_key=YOUR_API_KEY\` to the URL instead.
- **Paths:** pro-api adds a prefix: \`/protocols\` becomes \`/api/protocols\`, \`/prices/current/{coins}\` becomes \`/coins/prices/current/{coins}\`, \`/stablecoins\` becomes \`/stablecoins/stablecoins\`, \`/pools\` becomes \`/yields/v1/pools\`. Every free path is mapped in [llms.txt](https://api-docs.defillama.com/llms.txt), and the pro-only endpoints are in [llms-pro.txt](https://api-docs.defillama.com/llms-pro.txt).
- **Errors on pro-api:** \`401 {"error":"API key is missing"}\` means no key was sent, \`500 {"error":"API Key is wrong"}\` means the key is not valid.
- **Errors on the free hosts** (\`api.llama.fi\`, \`coins.llama.fi\`, \`stablecoins.llama.fi\`, \`yields.llama.fi\`): they never read a key. A 429 means the request belongs on pro-api.llama.fi. A 402 means the endpoint needs pro-api, not that the plan expired. A 200 proves nothing about the key.
- **Check a key:** \`https://pro-api.llama.fi/usage/{YOUR_API_KEY}\` returns \`{"creditsLeft": ...}\`. This endpoint takes the key at the end of the path, not in the header. A key that does not exist gets \`{"creditsLeft": 0}\`, not an error.`

function generateIndex(freeEndpoints: Endpoint[], proEndpoints: Endpoint[], mappingTable: string): string {
  const freeGroups = groupByTag(freeEndpoints)
  const proGroups = groupByTag(proEndpoints)

  return `# DefiLlama API

> DefiLlama provides free, open-source DeFi analytics data. There are two separate APIs with different base URLs and authentication. Do NOT mix them.

${KEY_RULES}

## Important: Free API vs Pro API

The Free API and Pro API are entirely separate services.

| Feature | Free API | Pro API |
|---|---|---|
| Base URL | https://api.llama.fi for most endpoints, see the host of each group below | https://pro-api.llama.fi |
| Auth Required | No | Yes ($300/mo), \`x-api-key\` header |
| Rate Limit | Standard | Higher |
| Endpoints | ${freeEndpoints.length} | ${proEndpoints.length} exclusive + ${freeEndpoints.length} free with prefix |

## Free-to-Pro Path Mapping

With a key, call these on \`https://pro-api.llama.fi\` with the pro path and the \`x-api-key\` header.

${mappingTable}

## SDKs

**JavaScript** — \`npm install @defillama/api\` — [GitHub](https://github.com/DefiLlama/api-sdk)
**Python** — \`pip install defillama-sdk\` — [GitHub](https://github.com/DefiLlama/python-sdk)

## Free API Endpoints

Full documentation: [llms-free.txt](/llms-free.txt)

No authentication required. Each group has its own base URL.

${Array.from(freeGroups.entries())
  .map(
    ([tag, eps]) =>
      `- **${formatTagName(tag)}** (\`${[...new Set(eps.map((e) => e.baseUrl))].join('`, `')}\`): ${eps.map((e) => `\`${e.path}\`${e.deprecated ? ' (deprecated)' : ''}`).join(', ')}`,
  )
  .join('\n')}

## Pro-Only API Endpoints (pro-api.llama.fi)

Full documentation: [llms-pro.txt](/llms-pro.txt)

Requires API key in the \`x-api-key\` header. Base URL: \`https://pro-api.llama.fi\`

${Array.from(proGroups.entries())
  .map(([tag, eps]) => `- **${formatTagName(tag)}**: ${eps.map((e) => `\`${e.path}\``).join(', ')}`)
  .join('\n')}

## Optional

- [OpenAPI spec (free)](/defillama-openapi-free.json): Full OpenAPI 3.0 specification for free endpoints
- [OpenAPI spec (pro)](/defillama-openapi-pro.json): Full OpenAPI 3.0 specification for pro endpoints
`
}

function generateDetailedFile(
  title: string,
  baseUrl: string,
  auth: string,
  endpoints: Endpoint[],
  proPaths: ReadonlyMap<string, string> = new Map(),
): string {
  const groups = groupByTag(endpoints)

  const sections = Array.from(groups.entries())
    .map(([tag, eps]) => {
      const header = `## ${formatTagName(tag)}`
      const entries = eps.map((e) => formatEndpoint(e, proPaths.get(e.path))).join('\n\n')
      return `${header}\n\n${entries}`
    })
    .join('\n\n---\n\n')

  return `# ${title}

> ${auth}

**Base URL for endpoints below:** \`${baseUrl}\` (unless an endpoint lists its own)

${sections}
`
}

/**
 * Builds an explicit mapping of every free endpoint path to its pro equivalent.
 * Pro users can call these on pro-api.llama.fi for higher rate limits.
 */
function buildFreeToProMapping(
  freeEndpoints: Endpoint[],
  allProEndpoints: Endpoint[],
): { freePath: string; proPath: string; summary: string }[] {
  const proPaths = new Set(allProEndpoints.map((e) => e.path))
  const mappings: { freePath: string; proPath: string; summary: string }[] = []

  const prefixes = ['/api/', '/coins/', '/stablecoins/', '/yields/', '/yields/v1/']

  for (const free of freeEndpoints) {
    for (const prefix of prefixes) {
      const candidate = prefix + free.path.replace(/^\//, '')
      if (proPaths.has(candidate)) {
        const summary = free.deprecated
          ? `**Deprecated on the free host, use the pro path.** ${free.summary}`
          : free.summary
        mappings.push({ freePath: free.path, proPath: candidate, summary })
        break
      }
    }
  }

  return mappings
}

function formatMappingTable(mappings: { freePath: string; proPath: string; summary: string }[]): string {
  const lines = ['| Free path | Pro path (pro-api.llama.fi) | Description |', '|---|---|---|']
  for (const m of mappings) {
    lines.push(`| \`${m.freePath}\` | \`${m.proPath}\` | ${m.summary} |`)
  }
  return lines.join('\n')
}

function main(): void {
  const freeSpec = join(ROOT, 'defillama-openapi-free.json')
  const proSpec = join(ROOT, 'defillama-openapi-pro.json')

  const freeEndpoints = loadEndpoints(freeSpec)
  const allProEndpoints = loadEndpoints(proSpec)

  /** Pro-only endpoints: those marked x-api-plan-only OR not present in free spec */
  const freeToProMapping = buildFreeToProMapping(freeEndpoints, allProEndpoints)

  /**
   * Pro-only = every pro path that is not the pro twin of a free endpoint. Twins are excluded even when
   * flagged x-api-plan-only (the deprecated free yields have /yields/v1/ twins), so they are not counted twice.
   */
  const mappedProPaths = new Set(freeToProMapping.map((m) => m.proPath))
  const proOnlyEndpoints = allProEndpoints.filter((e) => !mappedProPaths.has(e.path))
  const mappingTable = formatMappingTable(freeToProMapping)

  const llmsIndex = generateIndex(freeEndpoints, proOnlyEndpoints, mappingTable)
  const llmsFree = generateDetailedFile(
    'DefiLlama Free API (no API key)',
    'https://api.llama.fi',
    `Free API, for users with no API key. Each endpoint lists its free base URL and, under it, the URL to use with a key.

${KEY_RULES}`,
    freeEndpoints,
    new Map(freeToProMapping.map((m) => [m.freePath, m.proPath])),
  )
  const proNote = `Pro API — requires a paid API key ($300/mo). The pro-only endpoints below are NOT available on the free API.

${KEY_RULES}

## Free Endpoints Available on Pro (Higher Rate Limits)

Call these on \`https://pro-api.llama.fi\` with the pro path and the \`x-api-key\` header.

${mappingTable}`

  const llmsPro = generateDetailedFile(
    'DefiLlama Pro API (Paid)',
    'https://pro-api.llama.fi',
    proNote,
    proOnlyEndpoints,
  )

  writeFileSync(join(ROOT, 'llms.txt'), llmsIndex)
  writeFileSync(join(ROOT, 'llms-free.txt'), llmsFree)
  writeFileSync(join(ROOT, 'llms-pro.txt'), llmsPro)

  console.log('Generated:')
  console.log(`  llms.txt      — ${llmsIndex.split('\n').length} lines`)
  console.log(`  llms-free.txt — ${llmsFree.split('\n').length} lines`)
  console.log(`  llms-pro.txt  — ${llmsPro.split('\n').length} lines`)
  console.log(`  Free endpoints: ${freeEndpoints.length}`)
  console.log(`  Pro-only endpoints: ${proOnlyEndpoints.length}`)
}

main()
