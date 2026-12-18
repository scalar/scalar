import { expect, test } from '@playwright/test'
import { serveExample } from '@test/utils/serve-example'

import { sources } from '../utils/sources'

const modelNames = sources.find((source) => source.slug === 'model-names')?.content

test.describe('schema rendering', () => {
  test('uses inline object titles in OpenAPI array type signatures', async ({ page }) => {
    const example = await serveExample({
      expandAllModelSections: true,
      content: {
        openapi: '3.1.2',
        info: { title: 'Inline titled arrays', version: '1.0.0' },
        components: {
          schemas: {
            Collection: {
              type: 'object',
              properties: {
                pets: {
                  type: 'array',
                  items: { type: 'object', title: 'Pet', properties: { name: { type: 'string' } } },
                },
              },
            },
          },
        },
      },
    })

    await page.goto(`${example}#models`)

    const collection = page.getByRole('region', { name: 'Collection', exact: true })
    await expect(collection.getByText('pets', { exact: true })).toBeVisible()
    await expect(collection.getByText('array of Pet', { exact: true })).toBeVisible()
    await collection.getByRole('button', { name: 'pets', exact: true }).click()
    await expect(collection.getByText('name', { exact: true })).toBeVisible()
  })

  test('reveals a linked property in a non-default model array variant', async ({ page }) => {
    const example = await serveExample({
      content: {
        openapi: '3.1.0',
        info: { title: 'Teams API', version: '1.0.0' },
        paths: {},
        components: {
          schemas: {
            Team: {
              type: 'object',
              properties: {
                members: {
                  type: 'array',
                  items: {
                    oneOf: [
                      { type: 'object', title: 'Guest', properties: { nickname: { type: 'string' } } },
                      { type: 'object', title: 'Staff', properties: { email: { type: 'string' } } },
                    ],
                  },
                },
              },
            },
          },
        },
      },
    })

    await page.goto(`${example}#models/Team.members.~items.~oneOf-1.~p-email`)
    const model = page.getByRole('region', { name: 'Team', exact: true })
    await expect(model.getByRole('button', { name: 'members', exact: true })).toHaveAttribute('aria-expanded', 'true')
    await expect(model.getByRole('button', { name: 'Copy link to email', exact: true })).toBeVisible()
    await expect(model.getByRole('button', { name: 'Copy link to nickname', exact: true })).toHaveCount(0)
    await expect(model.locator('[tabindex="-1"]:focus')).toHaveText('email')
  })

  for (const identity of ['discriminator', 'named reference'] as const) {
    test(`reopens a copied variant property after reordering by ${identity}`, async ({ page, context }) => {
      await context.grantPermissions(['clipboard-write', 'clipboard-read'])
      const guest = {
        type: 'object',
        properties: { kind: { const: 'guest' }, nickname: { type: 'string' } },
      }
      const staff = {
        type: 'object',
        properties: {
          kind: { const: 'staff/admin.v2' },
          profile: { type: 'object', properties: { email: { type: 'string' } } },
        },
      }
      const inline = identity === 'discriminator'
      const variants = inline
        ? [staff, guest]
        : [{ $ref: '#/components/schemas/Staff' }, { $ref: '#/components/schemas/Guest' }]
      const content = (reordered: boolean) => ({
        openapi: '3.1.0',
        info: { title: 'Teams API', version: '1.0.0' },
        paths: {},
        components: {
          schemas: {
            Guest: guest,
            Staff: staff,
            Team: {
              type: 'object',
              properties: {
                members: {
                  type: 'array',
                  items: {
                    ...(inline || reordered ? { discriminator: { propertyName: 'kind' } } : {}),
                    oneOf: reordered ? [...variants].reverse() : variants,
                  },
                },
              },
            },
          },
        },
      })
      const example = await serveExample({
        content: content(false),
        expandAllModelSections: true,
        expandAllSchemaProperties: true,
      })
      await page.goto(`${example}#models/Team`)
      const model = page.getByRole('region', { name: 'Team', exact: true })
      await model.getByRole('button', { name: 'Copy link to email', exact: true }).press('Enter')
      await expect(page.getByText('Copied to the clipboard', { exact: true })).toBeVisible()
      const copied = new URL(await page.evaluate(() => navigator.clipboard.readText()))
      expect(copied.hash).toBe(
        inline
          ? '#models/Team::members(oneOf=staff%2Fadmin%2Ev2).profile.email'
          : '#models/Team::members(oneOf-ref=Staff).profile.email',
      )

      const reversed = await serveExample({ content: content(true) })
      copied.host = new URL(reversed).host
      const fresh = await context.newPage()
      await fresh.goto(copied.href)
      const freshModel = fresh.getByRole('region', { name: 'Team', exact: true })
      const focused = freshModel.locator('[tabindex="-1"]:focus')
      await expect(focused).toHaveText('email')
      await expect(focused).toHaveAttribute('id', /~oneOf-d-staff~2fadmin~2ev2/)
      await expect(freshModel.getByRole('button', { name: 'Copy link to nickname', exact: true })).toHaveCount(0)

      // Old links identify the variant by its position in the current document.
      copied.hash = 'models/Team.members.~items.~oneOf-1.~p-profile.~p-email'
      const legacy = await context.newPage()
      await legacy.goto(copied.href)
      await expect(legacy.locator('[tabindex="-1"]:focus')).toHaveText('email')
    })
  }

  test('reopens a copied field inside a nested allOf constraint', async ({ context, page }) => {
    await context.grantPermissions(['clipboard-write', 'clipboard-read'])
    const example = await serveExample({
      content: {
        openapi: '3.1.2',
        info: { title: 'Teams API', version: '1.0.0' },
        paths: {},
        components: {
          schemas: {
            Team: {
              type: 'object',
              properties: {
                'contact.preferences': {
                  allOf: [
                    {
                      if: { properties: { channel: { const: 'email' } }, required: ['channel'] },
                      then: { type: 'object', properties: { email: { type: 'string' } } },
                    },
                    {
                      if: { properties: { channel: { const: 'sms' } }, required: ['channel'] },
                      then: { type: 'object', properties: { phone: { type: 'string' } } },
                    },
                  ],
                },
              },
            },
          },
        },
      },
    })
    await page.goto(`${example}#models/Team`)
    const model = page.getByRole('region', { name: 'Team', exact: true })
    const constraints = model.getByRole('button', { name: 'Conditional constraints', exact: true })
    await expect(constraints).toHaveCount(2)
    await expect(constraints.first()).toHaveAttribute('aria-expanded', 'false')
    await constraints.first().press('Enter')
    await model.getByRole('button', { name: 'Copy link to email', exact: true }).press('Enter')
    await expect(page.getByText('Copied to the clipboard', { exact: true })).toBeVisible()

    const copied = await page.evaluate(() => navigator.clipboard.readText())
    const fresh = await context.newPage()
    await fresh.goto(copied)
    const freshModel = fresh.getByRole('region', { name: 'Team', exact: true })
    const freshConstraints = freshModel.getByRole('button', { name: 'Conditional constraints', exact: true })
    await expect(freshConstraints.first()).toHaveAttribute('aria-expanded', 'true')
    await expect(freshConstraints.last()).toHaveAttribute('aria-expanded', 'false')
    await expect(freshModel.locator('[tabindex="-1"]:focus')).toHaveText('email')
    await freshConstraints.first().press('Enter')
    await expect(freshConstraints.first()).toHaveAttribute('aria-expanded', 'false')
  })

  for (const layout of ['modern', 'classic'] as const) {
    test(`opens the same nested model property URL in ${layout}`, async ({ page }) => {
      const example = await serveExample({
        layout,
        content: {
          openapi: '3.1.0',
          info: { title: 'Customers API', version: '1.0.0' },
          paths: {},
          components: {
            schemas: {
              Customer: {
                type: 'object',
                properties: {
                  profile: { type: 'object', properties: { email: { type: 'string' } } },
                },
              },
            },
          },
        },
      })

      await page.goto(`${example}#models/Customer.profile.~p-email`)
      await expect(page.locator('[id$="models/Customer.profile.~p-email"]')).toBeFocused()

      if (layout === 'classic') {
        await page.goto(`${example}#models/Customer.profile.email`)
        await expect(page.locator('[id$="models/Customer.profile.email"]')).toBeFocused()
      }
    })

    test(`indents array-of-object query parameters in ${layout} (#10380)`, async ({ page }) => {
      const example = await serveExample({
        layout,
        hideModels: true,
        content: {
          openapi: '3.2.1',
          info: { title: 'Nested query parameters', version: '1.0.0' },
          paths: {
            '/search': {
              get: {
                summary: 'Search records',
                parameters: [
                  {
                    name: 'filters',
                    in: 'query',
                    description: 'Filters applied to the search.',
                    schema: { type: 'array', items: { $ref: '#/components/schemas/Filter' } },
                  },
                  { name: 'limit', in: 'query', schema: { type: 'integer' } },
                ],
                responses: { '200': { description: 'OK' } },
              },
            },
          },
          components: {
            schemas: {
              Filter: {
                type: 'object',
                properties: { field: { type: 'string' }, value: { type: 'string' } },
              },
            },
          },
        },
      })
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(example)

      const operation = page.getByRole('region', { name: 'Search records', exact: true })
      if (layout === 'classic') {
        await operation.getByRole('button', { name: 'GET /search Search records Copy link', exact: true }).click()
      }

      const parameters = operation.getByRole('list', { name: 'Query Parameters', exact: true })
      await expect(parameters.getByText('field', { exact: true })).toBeVisible()
      await expect(parameters.getByText('value', { exact: true })).toBeVisible()
      await expect(parameters.getByText('limit', { exact: true })).toBeVisible()
      await expect(parameters).toHaveScreenshot(`nested-query-parameters-${layout}.png`)
    })
  }

  test('renders model properties with correct names and types', async ({ page }) => {
    const example = await serveExample({ content: modelNames })

    await page.goto(`${example}#models`)
    await page.setViewportSize({ width: 800, height: 600 })

    const modelsRegion = page.getByRole('region', { name: 'Models' })
    await expect(modelsRegion).toBeVisible()

    await modelsRegion.getByRole('button', { name: 'VehicleModel' }).click()
    const vehicleModel = modelsRegion.getByRole('region', { name: 'VehicleModel' })

    await expect(vehicleModel.getByText('Id', { exact: true })).toBeVisible()
    await expect(vehicleModel.getByText('Name', { exact: true })).toBeVisible()
    await expect(vehicleModel.getByText('Make', { exact: true })).toBeVisible()
    await expect(vehicleModel.getByText('Year', { exact: true })).toBeVisible()
    await expect(vehicleModel.getByText('LicensePlate', { exact: true })).toBeVisible()

    await expect(vehicleModel).toHaveScreenshot('vehicle-model-properties.png')
  })

  test('renders nested $ref schemas inline', async ({ page }) => {
    const example = await serveExample({ content: modelNames })

    await page.goto(`${example}#models`)
    await page.setViewportSize({ width: 800, height: 600 })

    const modelsRegion = page.getByRole('region', { name: 'Models' })
    await modelsRegion.getByRole('button', { name: 'VehicleModel' }).click()
    const vehicleModel = modelsRegion.getByRole('region', { name: 'VehicleModel' })

    await expect(vehicleModel.getByText('Address', { exact: true })).toBeVisible()
    await expect(vehicleModel.getByText('Services', { exact: true })).toBeVisible()

    await expect(vehicleModel).toHaveScreenshot('vehicle-model-refs.png')
  })

  test('renders all models from the document', async ({ page }) => {
    const example = await serveExample({ content: modelNames })

    await page.goto(`${example}#models`)
    await page.setViewportSize({ width: 800, height: 600 })

    const modelsRegion = page.getByRole('region', { name: 'Models' })
    await expect(modelsRegion).toBeVisible()

    await expect(modelsRegion.getByRole('button', { name: 'VehicleAddressModel' })).toBeVisible()
    await expect(modelsRegion.getByRole('button', { name: 'VehicleModel' })).toBeVisible()
    await expect(modelsRegion.getByRole('button', { name: 'VehicleServiceModel' })).toBeVisible()

    await expect(modelsRegion).toHaveScreenshot('all-models-collapsed.png')
  })

  test('lets a later allOf member override the description and title (#6974)', async ({ page }) => {
    const example = await serveExample({
      content: {
        openapi: '3.1.0',
        info: { title: 'allOf override', version: '1.0' },
        paths: {},
        components: {
          schemas: {
            UserBase: {
              type: 'object',
              title: 'BaseUser',
              description: 'Base user information',
              properties: {
                id: { type: 'integer', description: 'Unique user ID' },
                email: { type: 'string', description: 'User email address' },
              },
            },
            User: {
              title: 'UserDetailsHeader',
              allOf: [
                { $ref: '#/components/schemas/UserBase' },
                {
                  type: 'object',
                  title: 'UserDetails',
                  description: 'Full user information',
                  properties: { address: { type: 'string', description: 'Street address' } },
                },
              ],
            },
          },
        },
      },
    })

    await page.goto(`${example}#models`)
    await page.setViewportSize({ width: 800, height: 600 })

    const modelsRegion = page.getByRole('region', { name: 'Models' })
    // The top-level title takes precedence over the allOf members
    await modelsRegion.getByRole('button', { name: 'UserDetailsHeader' }).click()

    // The later allOf member overrides the referenced base description
    await expect(modelsRegion.getByText('Full user information')).toBeVisible()
    await expect(modelsRegion.getByText('Base user information')).toHaveCount(0)

    await expect(modelsRegion).toHaveScreenshot('allof-description-override.png')
  })

  test('expands nested object children', async ({ page }) => {
    const example = await serveExample({ content: modelNames })

    await page.goto(`${example}#models`)
    await page.setViewportSize({ width: 800, height: 600 })

    const modelsRegion = page.getByRole('region', { name: 'Models' })
    await modelsRegion.getByRole('button', { name: 'VehicleModel' }).click()
    const vehicleModel = modelsRegion.getByRole('region', { name: 'VehicleModel' })

    const addressToggle = vehicleModel.getByRole('button', { name: 'Address', exact: true })
    await expect(addressToggle).toBeVisible()
    await addressToggle.click()

    await expect(vehicleModel.getByText('AddressLine1', { exact: true })).toBeVisible()
    await expect(vehicleModel.getByText('City', { exact: true })).toBeVisible()
    await expect(vehicleModel.getByText('PostCode', { exact: true })).toBeVisible()

    await expect(vehicleModel).toHaveScreenshot('vehicle-model-nested-expanded.png')
  })
})
