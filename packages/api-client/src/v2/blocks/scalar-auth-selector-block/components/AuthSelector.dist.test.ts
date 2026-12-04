import { AuthSelector } from '@scalar/api-client/blocks/scalar-auth-selector-block'
import { createAuthStore } from '@scalar/workspace-store/entities/auth'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { mergeSecurity } from '@scalar/workspace-store/request-example'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

enableAutoUnmount(afterEach)

type DocumentSecuritySchemes = NonNullable<Parameters<typeof mergeSecurity>[0]>

const bearer = { fixtureAuth: { type: 'http', scheme: 'bearer' } } satisfies DocumentSecuritySchemes

type AuthField = {
  name: string
  schemes: DocumentSecuritySchemes
  label: string
  border: string
  isStatic?: boolean
  documentType?: 'asyncapi'
}

const fields: AuthField[] = [
  { name: 'static bearer token', schemes: bearer, label: 'Bearer Token', border: 'border-t' },
  { name: 'collapsible bearer token', schemes: bearer, label: 'Bearer Token', border: 'border-t', isStatic: false },
  {
    name: 'API key name',
    schemes: { fixtureAuth: { type: 'apiKey', in: 'header', name: 'X-API-Key' } },
    label: 'Name',
    border: 'border-t',
  },
  {
    name: 'broker API key value',
    schemes: { fixtureAuth: { type: 'apiKey', in: 'user' } },
    label: 'Value',
    border: 'border-t',
    documentType: 'asyncapi',
  },
  {
    name: 'OpenID Connect discovery URL',
    schemes: {
      fixtureAuth: { type: 'openIdConnect', openIdConnectUrl: 'https://example.com/.well-known/openid-configuration' },
    },
    label: 'Discovery URL',
    border: 'border-t',
  },
  {
    name: 'OAuth authorization URL',
    schemes: {
      fixtureAuth: {
        type: 'oauth2',
        flows: {
          authorizationCode: {
            authorizationUrl: 'https://example.com/authorize',
            tokenUrl: 'https://example.com/token',
            scopes: {},
          },
        },
      },
    },
    label: 'Auth URL',
    border: 'border-r-0',
  },
]

// The package export resolves to dist. Vue's source transform skips the prop check that warned in the published build.
describe('AuthSelector.dist', () => {
  it.each(fields)('renders the border for $name without a container class warning', (field) => {
    expect(import.meta.env.DEV).toBe(true)
    const warnings: string[] = []
    const securityRequirements = [{ fixtureAuth: [] }]
    const securitySchemes = mergeSecurity(field.schemes, {}, createAuthStore(), 'fixture')
    const isStatic = field.isStatic ?? true

    const wrapper = mount(AuthSelector, {
      attachTo: document.body,
      global: {
        config: {
          warnHandler: (message) => {
            if (message.includes('prop "containerClass"')) {
              warnings.push(message)
            }
          },
        },
      },
      props: {
        documentType: field.documentType ?? 'openapi',
        environment: { color: '#FFFFFF', variables: [] },
        eventBus: createWorkspaceEventBus(),
        hideSingleRequiredScheme: isStatic,
        isStatic,
        meta: { type: 'document' },
        proxyUrl: '',
        securityRequirements,
        securitySchemes,
        selectedSecurity: { selectedIndex: 0, selectedSchemes: securityRequirements },
        server: null,
        title: 'Authentication',
      },
    })

    const label = wrapper.findAll('label').find((candidate) => candidate.text() === field.label)
    expect(label?.element.closest('td')?.classList.contains(field.border)).toBe(true)
    expect(warnings).toStrictEqual([])
  })
})
