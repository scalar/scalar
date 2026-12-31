import { describe, expect, it } from 'vitest'

import { createSpecificationValidator } from './create-specification-validator'
import type { ValidateOptions } from './types'
import { createValidator, validate as validateSchema } from './validate'

const validate = createSpecificationValidator({
  schemas: { '1.0': { type: 'object' } },
  detectVersion: () => '1.0' as const,
  errors: { emptyOrInvalid: 'Invalid document', versionNotSupported: 'Unsupported version' },
})

describe('create-specification-validator', () => {
  it.each([
    ['createSpecificationValidator', validate],
    ['createValidator', createValidator({ type: 'object' })],
    ['validate', (input: string, options?: ValidateOptions) => validateSchema(input, {}, options)],
  ] as const)('%s rejects duplicate JSON keys in both error modes', (_, check) => {
    const document = '{"x":1,"x":2}'
    const message = 'Map keys must be unique at line 1, column 8:\n\n{"x":1,"x":2}\n       ^\n'
    expect(check(document)).toStrictEqual({ valid: false, errors: [{ message }] })
    expect(() => check(document, { throwOnError: true })).toThrow(message)
  })

  it('parses YAML with many aliases before validating the specification', () => {
    const document = [
      'shared: &shared value',
      ...Array.from({ length: 200 }, (_, index) => `item${index}: *shared`),
    ].join('\n')
    const result = validate(document)

    expect(result.valid).toBe(true)
    expect(result.schema?.item199).toBe('value')
    expect(result.errors).toStrictEqual([])
  })

  it.each(['block', 'flow'])('limits aliases in %s YAML and respects throwOnError', (style) => {
    const lines = [
      'l0: &l0 value',
      ...Array.from(
        { length: 5 },
        (_, index) => `l${index + 1}: &l${index + 1} [${Array(10).fill(`*l${index}`).join(', ')}]`,
      ),
    ]
    const document = style === 'flow' ? `{${lines.join(', ')}}` : lines.join('\n')

    const result = validate(document)
    expect(result.valid).toBe(false)
    expect(result.errors[0]?.message).toContain('Excessive alias count')
    expect(() => validate(document, { throwOnError: true })).toThrow('Excessive alias count')
  })
})
