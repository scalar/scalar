import type { Icon } from '@scalar/components/icon'
import type { TargetId } from '@scalar/types/snippetz'

/** Use the TypeScript icon for Angular because its HttpClient examples are TypeScript. */
export const getClientIcon = (target: TargetId): Icon => {
  if (target === 'angular') {
    return 'programming-language-typescript'
  }
  return `programming-language-${target === 'js' ? 'javascript' : target}`
}
