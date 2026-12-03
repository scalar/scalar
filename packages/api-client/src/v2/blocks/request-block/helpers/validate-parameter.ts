import { REGEX } from '@scalar/helpers/regex/regex-helpers'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

/**
 * Checks if the value of a example parameter is the expected type or format
 */
export const validateParameter = (
  schema?: SchemaObject,
  value?: string | File | null,
  isRequired: boolean = false,
): { ok: true } | { ok: false; message: string } => {
  if (!schema || !('type' in schema) || typeof value !== 'string') {
    return { ok: true }
  }

  // An optional parameter left empty is not sent, so there is nothing to validate.
  if (value === '' && !isRequired) {
    return { ok: true }
  }

  // Numbers and integers validation
  if (schema.type === 'integer' || schema.type === 'number') {
    const numberValue = Number(value)

    if (isNaN(numberValue)) {
      return { ok: false, message: 'Value must be a number (e.g., 42.5)' }
    }

    if (schema.type === 'integer' && !Number.isInteger(numberValue)) {
      return { ok: false, message: 'Value must be a whole number (e.g., 42)' }
    }

    if (schema.minimum !== undefined && numberValue < schema.minimum) {
      return { ok: false, message: `Value must be ${schema.minimum} or greater` }
    }
    if (schema.maximum !== undefined && numberValue > schema.maximum) {
      return { ok: false, message: `Value must be ${schema.maximum} or less` }
    }
  }

  // string validations
  if (schema.type === 'string' && schema.format) {
    // Environment and faker variables are resolved when the request is sent.
    if (
      (schema.format === 'date' || schema.format === 'date-time' || schema.format === 'time') &&
      [...value.matchAll(REGEX.VARIABLES)].some(([match, key]) => match === value && key?.trim())
    ) {
      return { ok: true }
    }

    if (schema.format === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) {
      return { ok: false, message: 'Please enter a valid date in YYYY-MM-DD format (e.g., 2024-03-20)' }
    }
    if (
      schema.format === 'date-time' &&
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i.test(value ?? '')
    ) {
      return {
        ok: false,
        message: 'Please enter a valid date and time in RFC 3339 format (e.g., 2024-03-20T13:45:30Z)',
      }
    }
    if (schema.format === 'time' && !/^\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/i.test(value ?? '')) {
      return {
        ok: false,
        message: 'Please enter a valid time in HH:MM:SS format (e.g., 13:45:30)',
      }
    }
    if (schema.format === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value ?? '')) {
      return { ok: false, message: 'Please enter a valid email address (e.g., user@example.com)' }
    }
    if (schema.format === 'uri' && !/^[a-zA-Z][a-zA-Z0-9+.-]*:.+$/.test(value ?? '')) {
      return { ok: false, message: 'Please enter a valid URI (e.g., https://example.com)' }
    }
  }

  return { ok: true }
}
