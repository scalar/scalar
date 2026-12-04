import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  buildDependencyChangelogContext,
  buildPullRequestContext,
  buildSystemPrompt,
  generateReleaseNote,
} from './generate-release-note'

const product = {
  displayName: 'Example Product',
  description: 'an example package',
}

describe('generate-release-note', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('builds the default system prompt', () => {
    const prompt = buildSystemPrompt({ product })

    expect(prompt).toContain('You write release notes for Example Product')
    expect(prompt).toContain('JSON object')
    expect(prompt).toContain('Pull request context')
  })

  it('omits the pull request input line when there is no pull request context', () => {
    const prompt = buildSystemPrompt({ product, includePullRequestContext: false })

    expect(prompt).not.toContain('Pull request context')
    expect(prompt).toContain('Dependency CHANGELOG')
  })

  it('describes pull request context in the system prompt only when pull requests are supplied', async () => {
    const systemPrompts: string[] = []
    const provider = {
      name: 'test',
      generateJson: ({ systemPrompt }: { systemPrompt: string }) => {
        systemPrompts.push(systemPrompt)
        return Promise.resolve({ version: '1.2.3', title: 'Imports are easier' })
      },
    }
    const options = {
      packageName: '@example/client',
      version: '1.2.3',
      date: '2026-06-19',
      changelogSection: '- Added an import flow',
      releaseUrl: 'https://github.com/example/repo/blob/main/CHANGELOG.md#123',
      product,
      provider,
    }

    await generateReleaseNote(options)
    await generateReleaseNote({
      ...options,
      pullRequests: new Map([[1, { number: 1, title: 'First', body: 'First body' }]]),
    })

    expect(systemPrompts[0]).not.toContain('Pull request context')
    expect(systemPrompts[1]).toContain('Pull request context')
  })

  it('tells a custom system prompt whether pull request context is present', () => {
    const systemPrompt = vi.fn(() => 'custom prompt')

    buildSystemPrompt({ product, prompts: { systemPrompt }, includePullRequestContext: false })
    buildSystemPrompt({ product, prompts: { systemPrompt } })

    expect(systemPrompt).toHaveBeenNthCalledWith(1, {
      product,
      includePullRequestContext: false,
      maxHighlights: 5,
      maxHighlightLength: 280,
    })
    expect(systemPrompt).toHaveBeenNthCalledWith(2, {
      product,
      includePullRequestContext: true,
      maxHighlights: 5,
      maxHighlightLength: 280,
    })
  })

  it('states the highlight limit in the default system prompt', () => {
    expect(buildSystemPrompt({ product })).toContain('highlights (optional array, max 5)')
    expect(buildSystemPrompt({ product, maxHighlights: 10 })).toContain('highlights (optional array, max 10)')
    expect(buildSystemPrompt({ product, maxHighlights: 10 })).toContain('at most 10, each max 280 characters')
  })

  it('passes the highlight limit to a custom system prompt', () => {
    const systemPrompt = vi.fn(() => 'custom prompt')

    buildSystemPrompt({ product, prompts: { systemPrompt }, maxHighlights: 10 })

    expect(systemPrompt).toHaveBeenCalledWith({
      product,
      includePullRequestContext: true,
      maxHighlights: 10,
      maxHighlightLength: 280,
    })
  })

  it('states the highlight length limit in the default system prompt', () => {
    expect(buildSystemPrompt({ product })).toContain('each max 280 characters')
    expect(buildSystemPrompt({ product, maxHighlightLength: 400 })).toContain('each max 400 characters')
  })

  it('passes the highlight length limit to a custom system prompt', () => {
    const systemPrompt = vi.fn(() => 'custom prompt')

    buildSystemPrompt({ product, prompts: { systemPrompt }, maxHighlightLength: 400 })

    expect(systemPrompt).toHaveBeenCalledWith({
      product,
      includePullRequestContext: true,
      maxHighlights: 5,
      maxHighlightLength: 400,
    })
  })

  it('renders dependency changelog context', () => {
    const block = buildDependencyChangelogContext([
      {
        packageName: '@example/client',
        version: '1.2.3',
        changelogSection: '- Added an import flow',
      },
    ])

    expect(block).toContain('### Dependency CHANGELOG: @example/client@1.2.3')
    expect(block).toContain('Added an import flow')
  })

  it('renders pull request context in number order', () => {
    const block = buildPullRequestContext(
      new Map([
        [2, { number: 2, title: 'Second', body: 'Second body' }],
        [1, { number: 1, title: 'First', body: '' }],
      ]),
    )

    expect(block.indexOf('PR #1')).toBeLessThan(block.indexOf('PR #2'))
    expect(block).toContain('(no description)')
  })

  it('generates a validated release note through a custom provider', async () => {
    const note = await generateReleaseNote({
      packageName: '@example/client',
      version: '1.2.3',
      date: '2026-06-19',
      changelogSection: '- Added an import flow',
      releaseUrl: 'https://github.com/example/repo/blob/main/CHANGELOG.md#123',
      product,
      provider: {
        name: 'test',
        generateJson: async () => ({
          version: '1.2.3',
          title: 'Imports are easier',
          description: 'The import flow now handles more cases.',
          highlights: ['Added a clearer import flow.'],
        }),
      },
    })

    expect(note).toStrictEqual({
      version: '1.2.3',
      date: '2026-06-19',
      title: 'Imports are easier',
      content: [
        {
          type: 'paragraph',
          text: 'The import flow now handles more cases.',
        },
        {
          type: 'list',
          items: ['Added a clearer import flow.'],
          ordered: false,
        },
        {
          type: 'href',
          href: 'https://github.com/example/repo/blob/main/CHANGELOG.md#123',
          label: 'Read full release notes',
        },
      ],
    })
  })

  it('retries with feedback and recovers when the first response trips a schema limit', async () => {
    // A highlight that runs past the 280-character limit, the exact failure
    // that broke the release pipeline in CI.
    const tooLongHighlight = `Fixed schema composition rendering. ${'x'.repeat(300)}`
    const generateJson = vi
      .fn()
      .mockResolvedValueOnce({
        version: '1.61.0',
        title: 'Schema composition fixes',
        highlights: [tooLongHighlight, 'Added AsyncAPI operation rendering.'],
      })
      .mockResolvedValueOnce({
        version: '1.61.0',
        title: 'Schema composition fixes',
        highlights: ['Fixed schema composition rendering.', 'Added AsyncAPI operation rendering.'],
      })

    const note = await generateReleaseNote({
      packageName: '@scalar/api-reference',
      version: '1.61.0',
      date: '2026-06-22',
      changelogSection: '- fix(api-reference): schema composition',
      releaseUrl: 'https://github.com/example/repo/blob/main/CHANGELOG.md#1610',
      product,
      provider: { name: 'test', generateJson },
    })

    expect(generateJson).toHaveBeenCalledTimes(2)
    expect(note.title).toBe('Schema composition fixes')

    // The retry resends the prompt with the previous output and the error fed back.
    const retryPrompt = generateJson.mock.calls[1]?.[0]?.userPrompt as string
    expect(retryPrompt).toContain('Your previous response was:')
    expect(retryPrompt).toContain('failed validation')
  })

  describe('highlight limit', () => {
    const baseOptions = {
      packageName: '@example/client',
      version: '1.2.3',
      date: '2026-06-19',
      changelogSection: '- Added many things',
      releaseUrl: 'https://github.com/example/repo/blob/main/CHANGELOG.md#123',
      product,
    }

    const highlights = (count: number): string[] =>
      Array.from({ length: count }, (_, index) => `Shipped change number ${index + 1}.`)

    it('accepts up to the configured number of highlights', async () => {
      const note = await generateReleaseNote({
        ...baseOptions,
        maxHighlights: 10,
        provider: {
          name: 'test',
          generateJson: async () => ({ version: '1.2.3', title: 'A big release', highlights: highlights(10) }),
        },
      })

      expect(note.content).toContainEqual({ type: 'list', items: highlights(10), ordered: false })
    })

    it('rejects more highlights than the configured limit', async () => {
      const generateJson = vi
        .fn()
        .mockResolvedValue({ version: '1.2.3', title: 'A big release', highlights: highlights(11) })
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(
        generateReleaseNote({ ...baseOptions, maxHighlights: 10, provider: { name: 'test', generateJson } }),
      ).rejects.toThrow(/failed validation/)
      expect(generateJson).toHaveBeenCalledTimes(3)
    })

    it('rejects more than five highlights by default', async () => {
      const generateJson = vi
        .fn()
        .mockResolvedValue({ version: '1.2.3', title: 'A big release', highlights: highlights(6) })
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(generateReleaseNote({ ...baseOptions, provider: { name: 'test', generateJson } })).rejects.toThrow(
        /failed validation/,
      )
    })

    it.each([0, 21, 2.5, Number.NaN])('refuses a maxHighlights of %s before calling the provider', async (value) => {
      const generateJson = vi.fn()

      await expect(
        generateReleaseNote({ ...baseOptions, maxHighlights: value, provider: { name: 'test', generateJson } }),
      ).rejects.toThrow(/maxHighlights must be an integer between 1 and 20/)
      expect(generateJson).not.toHaveBeenCalled()
    })

    it('sizes the default output token budget for the highlight limit', async () => {
      const generateJson = vi.fn().mockResolvedValue({ version: '1.2.3', title: 'A release' })
      const provider = { name: 'test', generateJson }

      await generateReleaseNote({ ...baseOptions, provider })
      await generateReleaseNote({ ...baseOptions, provider, maxHighlights: 10 })
      await generateReleaseNote({ ...baseOptions, provider, maxHighlights: 10, maxOutputTokens: 4000 })

      expect(generateJson.mock.calls.map(([call]) => call.maxOutputTokens)).toStrictEqual([1024, 1536, 4000])
    })
  })

  it('gives up after exhausting retries when every response is invalid', async () => {
    const generateJson = vi.fn().mockResolvedValue({ version: '1.2.3', title: '' })

    await expect(
      generateReleaseNote({
        packageName: '@example/client',
        version: '1.2.3',
        date: '2026-06-19',
        changelogSection: '- something',
        releaseUrl: 'https://github.com/example/repo/blob/main/CHANGELOG.md#123',
        product,
        provider: { name: 'test', generateJson },
      }),
    ).rejects.toThrow(/failed validation/)
    expect(generateJson).toHaveBeenCalledTimes(3)
  })
  describe('highlight length', () => {
    const baseOptions = {
      packageName: '@example/client',
      version: '1.2.3',
      date: '2026-06-19',
      changelogSection: '- Added credential masking',
      releaseUrl: 'https://github.com/example/repo/blob/main/CHANGELOG.md#123',
      product,
    }

    /** The highlight that failed a consumer release: 211 characters. */
    const overlongHighlight =
      'Credential masking is now applied in C#, Dart, Java, Kotlin, PHP, Ruby, and Swift SDKs: base URLs with `user:pass@` userinfo are redacted in logs, errors, and debug dumps while leaving actual requests unchanged.'

    const listItems = (note: { content?: Array<{ type: string; items?: string[] }> }): string[] | undefined =>
      note.content?.find((block) => block.type === 'list')?.items

    it('validates highlights against the configured length and states it in the prompt', async () => {
      const generateJson = vi
        .fn()
        .mockResolvedValue({ version: '1.2.3', title: 'Credential masking', highlights: [overlongHighlight] })

      const note = await generateReleaseNote({
        ...baseOptions,
        maxHighlightLength: 250,
        provider: { name: 'test', generateJson },
      })

      expect(generateJson).toHaveBeenCalledTimes(1)
      expect(generateJson.mock.calls[0]?.[0]?.systemPrompt).toContain('each max 250 characters')
      expect(listItems(note)).toStrictEqual([overlongHighlight])
    })

    it('shortens a highlight that is still too long on the last attempt and logs both versions', async () => {
      const generateJson = vi.fn().mockResolvedValue({
        version: '1.2.3',
        title: 'Credential masking',
        highlights: [overlongHighlight, 'Added a clearer import flow.'],
      })
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      const note = await generateReleaseNote({
        ...baseOptions,
        maxHighlightLength: 100,
        provider: { name: 'test', generateJson },
      })

      expect(generateJson).toHaveBeenCalledTimes(3)
      expect(listItems(note)).toStrictEqual([
        'Credential masking is now applied in C#, Dart, Java, Kotlin, PHP, Ruby, and Swift SDKs.',
        'Added a clearer import flow.',
      ])
      const shortenWarning = warn.mock.calls.map(([message]) => String(message)).find((m) => m.startsWith('Shortened'))
      expect(shortenWarning).toContain(JSON.stringify(overlongHighlight))
      expect(shortenWarning).toContain(
        JSON.stringify('Credential masking is now applied in C#, Dart, Java, Kotlin, PHP, Ruby, and Swift SDKs.'),
      )
    })

    it('leaves valid highlights alone when it shortens another one', async () => {
      // 42 UTF-16 units but 40 characters, which the schema accepts at a 40-character limit.
      const emojiHighlight = `${'a'.repeat(38)}🚀🚀`
      const generateJson = vi.fn().mockResolvedValue({
        version: '1.2.3',
        title: 'Credential masking',
        highlights: [emojiHighlight, overlongHighlight],
      })
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      const note = await generateReleaseNote({
        ...baseOptions,
        maxHighlightLength: 40,
        maxAttempts: 1,
        provider: { name: 'test', generateJson },
      })

      expect(listItems(note)?.[0]).toBe(emojiHighlight)
      expect(listItems(note)?.[1]).toBe('Credential masking is now applied in C#.')
      expect(warn.mock.calls.filter(([message]) => String(message).startsWith('Shortened'))).toHaveLength(1)
    })

    it('keeps model output on a single log line when it shortens a highlight', async () => {
      const injected = `Fixed a bug.\n::set-output name=pwned::yes\u2028::error::boom ${'x'.repeat(300)}`
      const generateJson = vi.fn().mockResolvedValue({ version: '1.2.3', title: 'Fixes', highlights: [injected] })
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await generateReleaseNote({ ...baseOptions, maxAttempts: 1, provider: { name: 'test', generateJson } })

      const shortenWarning = warn.mock.calls.map(([message]) => String(message)).find((m) => m.startsWith('Shortened'))
      expect(shortenWarning).toBeDefined()
      expect(shortenWarning).not.toMatch(/[\n\r\u2028\u2029]/)
    })

    it('throws without claiming a fix when the shortened payload still fails validation', async () => {
      // shortenHighlight always returns text that fits, so stand in a broken one to reach this path.
      vi.resetModules()
      vi.doMock('./shorten-highlight', () => ({ shortenHighlight: (text: string) => `${text} and more` }))
      const { generateReleaseNote: generateWithBrokenShortener } = await import('./generate-release-note')
      const generateJson = vi
        .fn()
        .mockResolvedValue({ version: '1.2.3', title: 'Credential masking', highlights: [overlongHighlight] })
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      try {
        await expect(
          generateWithBrokenShortener({
            ...baseOptions,
            maxHighlightLength: 100,
            maxAttempts: 1,
            provider: { name: 'test', generateJson },
          }),
        ).rejects.toThrow(/failed validation/)
        expect(warn.mock.calls.some(([message]) => String(message).startsWith('Shortened'))).toBe(false)
      } finally {
        vi.doUnmock('./shorten-highlight')
        vi.resetModules()
      }
    })

    it('keeps the model rewrite when a retry fixes the highlight', async () => {
      const generateJson = vi
        .fn()
        .mockResolvedValueOnce({ version: '1.2.3', title: 'Credential masking', highlights: [overlongHighlight] })
        .mockResolvedValueOnce({
          version: '1.2.3',
          title: 'Credential masking',
          highlights: ['SDK logs and errors now redact credentials in base URLs.'],
        })
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      const note = await generateReleaseNote({
        ...baseOptions,
        maxHighlightLength: 100,
        provider: { name: 'test', generateJson },
      })

      expect(generateJson).toHaveBeenCalledTimes(2)
      expect(listItems(note)).toStrictEqual(['SDK logs and errors now redact credentials in base URLs.'])
      expect(warn.mock.calls.some(([message]) => String(message).startsWith('Shortened'))).toBe(false)
    })

    it('still fails when the last attempt has a problem other than highlight length', async () => {
      const generateJson = vi.fn().mockResolvedValue({ version: '1.2.3', title: '', highlights: [overlongHighlight] })
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(
        generateReleaseNote({ ...baseOptions, maxHighlightLength: 100, provider: { name: 'test', generateJson } }),
      ).rejects.toThrow(/failed validation/)
      expect(warn.mock.calls.some(([message]) => String(message).startsWith('Shortened'))).toBe(false)
    })

    it('still fails when the last attempt has too many highlights, even if they are also too long', async () => {
      const generateJson = vi.fn().mockResolvedValue({
        version: '1.2.3',
        title: 'Credential masking',
        highlights: Array.from({ length: 6 }, () => overlongHighlight),
      })
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(generateReleaseNote({ ...baseOptions, provider: { name: 'test', generateJson } })).rejects.toThrow(
        /failed validation/,
      )
    })

    it.each([39, 501, 280.5, Number.NaN])(
      'refuses a maxHighlightLength of %s before calling the provider',
      async (value) => {
        const generateJson = vi.fn()

        await expect(
          generateReleaseNote({ ...baseOptions, maxHighlightLength: value, provider: { name: 'test', generateJson } }),
        ).rejects.toThrow(/maxHighlightLength must be an integer between 40 and 500/)
        expect(generateJson).not.toHaveBeenCalled()
      },
    )

    it('sizes the default output token budget for the highlight length', async () => {
      const generateJson = vi.fn().mockResolvedValue({ version: '1.2.3', title: 'A release' })
      const provider = { name: 'test', generateJson }

      await generateReleaseNote({ ...baseOptions, provider, maxHighlights: 10, maxHighlightLength: 280 })
      await generateReleaseNote({ ...baseOptions, provider, maxHighlights: 10, maxHighlightLength: 500 })

      expect(generateJson.mock.calls.map(([call]) => call.maxOutputTokens)).toStrictEqual([1536, 2546])
    })
  })

  describe('attempts', () => {
    const options = {
      packageName: '@example/client',
      version: '1.2.3',
      date: '2026-06-19',
      changelogSection: '- something',
      releaseUrl: 'https://github.com/example/repo/blob/main/CHANGELOG.md#123',
      product,
    }

    it.each([1, 5])('asks the provider %s times when maxAttempts says so', async (maxAttempts) => {
      const generateJson = vi.fn().mockResolvedValue({ version: '1.2.3', title: '' })
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)

      await expect(
        generateReleaseNote({ ...options, maxAttempts, provider: { name: 'test', generateJson } }),
      ).rejects.toThrow(/failed validation/)
      expect(generateJson).toHaveBeenCalledTimes(maxAttempts)
    })

    it.each([0, 6, 1.5])('refuses a maxAttempts of %s before calling the provider', async (maxAttempts) => {
      const generateJson = vi.fn()

      await expect(
        generateReleaseNote({ ...options, maxAttempts, provider: { name: 'test', generateJson } }),
      ).rejects.toThrow(/maxAttempts must be an integer between 1 and 5/)
      expect(generateJson).not.toHaveBeenCalled()
    })
  })
})
