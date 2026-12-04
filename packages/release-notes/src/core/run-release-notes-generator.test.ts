import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ReleaseNotesProduct } from '../config/types'
import { buildChangelogUrl, runReleaseNotesGeneratorForProduct } from './run-release-notes-generator'

describe('run-release-notes-generator', () => {
  it('builds changelog links from configured GitHub options', () => {
    const url = buildChangelogUrl({
      repo: 'example/repo',
      baseBranch: 'release',
      changelogPath: './packages/client/CHANGELOG.md',
      version: '1.2.3-beta.1',
    })

    expect(url).toBe('https://github.com/example/repo/blob/release/packages/client/CHANGELOG.md#123beta1')
  })

  const temporaryDirectories: string[] = []

  afterEach(async () => {
    vi.restoreAllMocks()

    await Promise.all(temporaryDirectories.map((directory) => rm(directory, { recursive: true, force: true })))
    temporaryDirectories.length = 0
  })

  /** A package whose changelog references a pull request, so PR fetching has something to find. */
  const createProduct = async (): Promise<ReleaseNotesProduct> => {
    const directory = await mkdtemp(join(tmpdir(), 'scalar-release-notes-generator-'))
    temporaryDirectories.push(directory)

    const changelogPath = join(directory, 'CHANGELOG.md')
    await writeFile(join(directory, 'package.json'), JSON.stringify({ name: '@example/client', version: '1.0.0' }))
    await writeFile(
      changelogPath,
      ['# @example/client', '', '## 1.0.0', '', '- Added an import flow (#123)'].join('\n'),
    )

    return {
      slug: 'client',
      packageName: '@example/client',
      displayName: 'Example Client',
      description: 'an API client for Example',
      changelogPath,
      outputPath: join(directory, 'RELEASE_NOTES.json'),
    }
  }

  const provider = {
    name: 'test',
    generateJson: async () => ({ version: '1.0.0', title: 'Imports are easier' }),
  }

  describe('pull request context', () => {
    it('skips the GitHub API entirely when pull request context is disabled', async () => {
      const product = await createProduct()
      const fetchImpl = vi.fn<typeof fetch>()
      vi.spyOn(console, 'log').mockImplementation(() => undefined)

      const result = await runReleaseNotesGeneratorForProduct({
        product,
        provider,
        github: { repo: 'example/repo', pullRequestContext: false },
        writeMarkdown: false,
        fetchImpl,
      })

      expect(fetchImpl).not.toHaveBeenCalled()
      expect(result.generated).toBe(true)

      const written = JSON.parse(await readFile(result.outputPath, 'utf-8')) as Array<{ version: string }>
      expect(written).toEqual([expect.objectContaining({ version: '1.0.0' })])
    })

    it('fetches referenced pull requests by default', async () => {
      const product = await createProduct()
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ number: 123, title: 'Add an import flow', body: 'Why it matters.' }), {
          headers: { 'content-type': 'application/json' },
        }),
      )
      vi.spyOn(console, 'log').mockImplementation(() => undefined)

      await runReleaseNotesGeneratorForProduct({
        product,
        provider,
        github: { repo: 'example/repo' },
        writeMarkdown: false,
        fetchImpl,
      })

      expect(fetchImpl).toHaveBeenCalledWith('https://api.github.com/repos/example/repo/pulls/123', expect.anything())
    })
  })

  describe('highlight limit', () => {
    const highlights = (count: number): string[] =>
      Array.from({ length: count }, (_, index) => `Shipped change number ${index + 1}.`)

    it('writes a note with more than five highlights when the product raises maxHighlights', async () => {
      const product = { ...(await createProduct()), maxHighlights: 10 }
      const generateJson = vi.fn(async () => ({ version: '1.0.0', title: 'A big release', highlights: highlights(10) }))
      vi.spyOn(console, 'log').mockImplementation(() => undefined)

      const result = await runReleaseNotesGeneratorForProduct({
        product,
        provider: { name: 'test', generateJson },
        github: { repo: 'example/repo', pullRequestContext: false },
        writeMarkdown: false,
      })

      expect(generateJson).toHaveBeenCalledTimes(1)
      expect(generateJson).toHaveBeenCalledWith(
        expect.objectContaining({ systemPrompt: expect.stringContaining('at most 10, each max 280 characters') }),
      )

      const written = JSON.parse(await readFile(result.outputPath, 'utf-8')) as Array<{
        content: Array<{ type: string; items?: string[] }>
      }>
      expect(written[0]?.content.find((block) => block.type === 'list')?.items).toStrictEqual(highlights(10))
    })

    it('keeps rejecting more than five highlights when the product does not set maxHighlights', async () => {
      const product = await createProduct()
      const generateJson = vi.fn(async () => ({ version: '1.0.0', title: 'A big release', highlights: highlights(6) }))
      vi.spyOn(console, 'log').mockImplementation(() => undefined)
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(
        runReleaseNotesGeneratorForProduct({
          product,
          provider: { name: 'test', generateJson },
          github: { repo: 'example/repo', pullRequestContext: false },
          writeMarkdown: false,
        }),
      ).rejects.toThrow(/failed validation/)
      expect(generateJson).toHaveBeenCalledWith(
        expect.objectContaining({ systemPrompt: expect.stringContaining('at most 5, each max 280 characters') }),
      )
    })
  })

  describe('highlight length', () => {
    const overlongHighlight =
      'Credential masking is now applied in C#, Dart, Java, Kotlin, PHP, Ruby, and Swift SDKs: base URLs with `user:pass@` userinfo are redacted in logs, errors, and debug dumps while leaving actual requests unchanged.'

    const readListItems = async (outputPath: string): Promise<string[] | undefined> => {
      const written = JSON.parse(await readFile(outputPath, 'utf-8')) as Array<{
        content: Array<{ type: string; items?: string[] }>
      }>
      return written[0]?.content.find((block) => block.type === 'list')?.items
    }

    it('writes a note with the highlight shortened when the model keeps it too long', async () => {
      const product = { ...(await createProduct()), maxHighlightLength: 100 }
      const generateJson = vi.fn(async () => ({
        version: '1.0.0',
        title: 'Credential masking',
        highlights: [overlongHighlight, 'Added an import flow.'],
      }))
      vi.spyOn(console, 'log').mockImplementation(() => undefined)
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      const result = await runReleaseNotesGeneratorForProduct({
        product,
        provider: { name: 'test', generateJson },
        github: { repo: 'example/repo', pullRequestContext: false },
        writeMarkdown: false,
        maxAttempts: 2,
      })

      expect(generateJson).toHaveBeenCalledTimes(2)
      expect(generateJson).toHaveBeenCalledWith(
        expect.objectContaining({ systemPrompt: expect.stringContaining('each max 100 characters') }),
      )
      expect(await readListItems(result.outputPath)).toStrictEqual([
        'Credential masking is now applied in C#, Dart, Java, Kotlin, PHP, Ruby, and Swift SDKs.',
        'Added an import flow.',
      ])
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(JSON.stringify(overlongHighlight)))
    })

    it('writes a highlight up to the ceiling when the product raises maxHighlightLength', async () => {
      const product = { ...(await createProduct()), maxHighlightLength: 500 }
      const longHighlight = `${'Long highlight '.repeat(33)}ends.`
      const generateJson = vi.fn(async () => ({
        version: '1.0.0',
        title: 'A big release',
        highlights: [longHighlight],
      }))
      vi.spyOn(console, 'log').mockImplementation(() => undefined)

      const result = await runReleaseNotesGeneratorForProduct({
        product,
        provider: { name: 'test', generateJson },
        github: { repo: 'example/repo', pullRequestContext: false },
        writeMarkdown: false,
      })

      expect(longHighlight).toHaveLength(500)
      expect(generateJson).toHaveBeenCalledTimes(1)
      expect(await readListItems(result.outputPath)).toStrictEqual([longHighlight])
    })
  })
})
