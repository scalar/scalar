import {
  Component,
  DestroyRef,
  type ElementRef,
  ErrorHandler,
  afterNextRender,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core'
import type { AnyApiReferenceConfiguration, ApiReferenceInstance } from '@scalar/types/api-reference'

/** Configuration accepted by the Angular component. */
export type {
  AnyApiReferenceConfiguration,
  ApiReferenceConfiguration,
  ApiReferenceConfigurationWithMultipleSources,
} from '@scalar/types/api-reference'

/** Set the same default integration metadata for single and multi-document configurations. */
const withIntegration = (configuration: AnyApiReferenceConfiguration): AnyApiReferenceConfiguration =>
  Array.isArray(configuration)
    ? configuration.map((source) => ({ _integration: 'angular', ...source }))
    : { _integration: 'angular', ...configuration }

/** Renders Scalar API Reference in a standalone Angular component. */
@Component({
  selector: 'scalar',
  template: '<div #mount></div>',
  styles: [':host { display: block; }'],
})
export class Scalar {
  /** The API description and renderer options. Replace this value to update the reference. */
  readonly configuration = input.required<AnyApiReferenceConfiguration>()

  private readonly mount = viewChild.required<ElementRef<HTMLDivElement>>('mount')
  private readonly destroyRef = inject(DestroyRef)
  private readonly errorHandler = inject(ErrorHandler)
  private reference?: ApiReferenceInstance

  constructor() {
    // Defer both the import and mount so SSR can render an empty host.
    afterNextRender(() => {
      void this.mountReference()
    })

    effect(() => {
      const configuration = this.configuration()
      this.reference?.updateConfiguration(withIntegration(configuration))
    })
  }

  private async mountReference(): Promise<void> {
    try {
      // Angular's bundler does not supply these flags for Vue's esm-bundler build.
      Object.assign(globalThis, {
        __VUE_OPTIONS_API__: true,
        __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: true,
        __VUE_PROD_DEVTOOLS__: false,
      })

      const { createApiReference } = await import('@scalar/api-reference')

      if (this.destroyRef.destroyed) {
        return
      }

      // Read the latest input in case it changed while the renderer was loading.
      const reference = createApiReference(this.mount().nativeElement, withIntegration(this.configuration()))
      this.reference = reference
      this.destroyRef.onDestroy(() => reference.destroy())
    } catch (error) {
      if (!this.destroyRef.destroyed) {
        this.errorHandler.handleError(error)
      }
    }
  }
}
