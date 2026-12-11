import type { InjectionKey, Ref } from 'vue'

import type { OperationRendererProps } from './types'

/** The renderer supplies its opt-in handler to links in either layout and in callbacks. */
export const RESPONSE_LINK_NAVIGATE: InjectionKey<Readonly<Ref<OperationRendererProps['onResponseLinkNavigate']>>> =
  Symbol('response-link-navigate')
