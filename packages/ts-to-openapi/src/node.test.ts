import {
  type Expression,
  ScriptTarget,
  createProgram,
  createSourceFile,
  forEachChild,
  isCallExpression,
} from 'typescript'
import { describe, expect, it } from 'vitest'

import { getSchemaFromNode } from './node'

/** Get the schema of the first argument passed to `Response.json()` */
const getPayloadSchema = (code: string) => {
  const sourceFile = createSourceFile('route.ts', code, ScriptTarget.Latest, true)
  const program = createProgram(
    ['route.ts'],
    { noResolve: true, noLib: true },
    {
      fileExists: (fileName) => fileName === 'route.ts',
      getCanonicalFileName: (fileName) => fileName,
      getCurrentDirectory: () => '',
      getDefaultLibFileName: () => '',
      getNewLine: () => '\n',
      getSourceFile: (fileName) => (fileName === 'route.ts' ? sourceFile : undefined),
      readFile: () => undefined,
      useCaseSensitiveFileNames: () => true,
      writeFile: () => undefined,
    },
  )

  let payload: Expression | undefined
  forEachChild(sourceFile, function visit(node) {
    if (isCallExpression(node) && node.expression.getText() === 'Response.json') {
      payload = node.arguments[0]
    }
    forEachChild(node, visit)
  })

  return getSchemaFromNode(payload!, program.getTypeChecker())
}

describe('getSchemaFromNode', () => {
  it('resolves an identifier to the value of its variable', () => {
    expect(getPayloadSchema("const GET = () => { const data = 'hello'; return Response.json(data) }")).toStrictEqual({
      type: 'string',
      example: 'hello',
    })
  })

  it.each([
    ['a destructured object', 'const GET = async () => { const { data } = await load(); return Response.json(data) }'],
    ['a destructured array', 'const GET = async () => { const [data] = await load(); return Response.json(data) }'],
    ['a function parameter', 'const GET = (data: unknown) => Response.json(data)'],
    ['a destructured parameter', 'const GET = (_: Request, { params }: Context) => Response.json(params)'],
    ['a named import', "import { users } from './users'; const GET = () => Response.json(users)"],
    ['a default import', "import users from './users'; const GET = () => Response.json(users)"],
  ])('falls back to an unknown type for %s', (_, code) => {
    expect(getPayloadSchema(code)).toStrictEqual({
      type: 'null',
      description: 'TODO: This is an unknown type',
    })
  })

  it('keeps the other properties of an object that contains an imported value', () => {
    expect(
      getPayloadSchema("import { users } from './users'; const GET = () => Response.json({ total: 2, items: users })"),
    ).toStrictEqual({
      type: 'object',
      properties: {
        total: { type: 'number', example: 2 },
        items: { type: 'null', description: 'TODO: This is an unknown type' },
      },
    })
  })
})
