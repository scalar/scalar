import { describe, expect, it } from 'vitest'
import { effectScope, ref } from 'vue'

import { useOperationResponseExample } from './use-operation-response-example'

describe('use-operation-response-example', () => {
  it('uses the named response actually shown when a document-wide example is selected', () => {
    const scope = effectScope()
    const selected = ref('Expedited')

    try {
      const result = scope.run(() =>
        useOperationResponseExample(
          () => ({
            '200': {
              content: {
                'application/json': {
                  examples: { Standard: { value: 'standard' }, Expedited: { value: 'expedited' } },
                },
              },
            },
          }),
          () => selected.value,
          () => ({}),
        ),
      )

      expect(result?.defaultResponseExample.value).toBe('Expedited')
      selected.value = 'Unrelated'
      expect(result?.defaultResponseExample.value).toBe('Standard')
    } finally {
      scope.stop()
    }
  })
})
