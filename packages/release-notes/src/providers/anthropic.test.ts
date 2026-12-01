import { describe, expect, it } from 'vitest'

import { createAnthropicProvider } from './anthropic'

describe('anthropic', () => {
  it('returns text content from the Anthropic response', async () => {
    const provider = createAnthropicProvider({
      apiKey: 'test-key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            content: [{ type: 'text', text: '{"version":"1.0.0","title":"Shipped"}' }],
          }),
          { status: 200 },
        ),
    })

    const result = await provider.generateJson({
      systemPrompt: 'system',
      userPrompt: 'user',
      schema: {},
      maxOutputTokens: 1024,
    })

    expect(result).toBe('{"version":"1.0.0","title":"Shipped"}')
  })

  it('sends the default model when none is configured', async () => {
    let requestBody: { model?: string } = {}
    const provider = createAnthropicProvider({
      apiKey: 'test-key',
      fetchImpl: (_url, init) => {
        requestBody = JSON.parse(String(init?.body))
        return Promise.resolve(
          new Response(JSON.stringify({ content: [{ type: 'text', text: '{}' }] }), { status: 200 }),
        )
      },
    })

    await provider.generateJson({
      systemPrompt: 'system',
      userPrompt: 'user',
      schema: {},
      maxOutputTokens: 1024,
    })

    expect(provider.defaultModel).toBe('claude-sonnet-4-6')
    expect(requestBody.model).toBe('claude-sonnet-4-6')
  })

  it('throws when the API returns an error response', async () => {
    const provider = createAnthropicProvider({
      apiKey: 'test-key',
      fetchImpl: async () => new Response('rate limited', { status: 429 }),
    })

    await expect(
      provider.generateJson({
        systemPrompt: 'system',
        userPrompt: 'user',
        schema: {},
        maxOutputTokens: 1024,
      }),
    ).rejects.toThrow('Anthropic API call failed (429): rate limited')
  })
  it.each([null, { content: 'invalid' }, { content: [{ type: 'text', text: 42 }] }])(
    'rejects malformed response fields: %j',
    async (body) => {
      const provider = createAnthropicProvider({
        apiKey: 'test-key',
        fetchImpl: async () => new Response(JSON.stringify(body)),
      })
      await expect(
        provider.generateJson({
          systemPrompt: 'system',
          userPrompt: 'user',
          schema: {},
          maxOutputTokens: 1024,
        }),
      ).rejects.toThrow('Anthropic API returned a malformed response')
    },
  )
})
