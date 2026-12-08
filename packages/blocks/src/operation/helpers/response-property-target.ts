import type { ApiReferenceEvents } from '@scalar/workspace-store/events'
import type { InjectionKey, ShallowRef } from 'vue'

type ResponsePropertyLink = NonNullable<ApiReferenceEvents['copy-url:nav-item']['responseProperty']>

/** The active response property navigation for one mounted API Reference. */
export const RESPONSE_PROPERTY_TARGET: InjectionKey<ShallowRef<ResponsePropertyLink | undefined>> =
  Symbol('response-property-target')
