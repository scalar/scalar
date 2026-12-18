import { type Ref, onScopeDispose, ref } from 'vue'

type ConsentResponse = 'accepted' | 'declined' | 'dismissed'

/** Confirm each upload separately so saved terms never authorize sharing another API. */
export const useUploadConsent = (): {
  document: Ref<string>
  request: (document: string) => Promise<ConsentResponse>
  respond: (response: ConsentResponse) => void
} => {
  const document = ref('')
  const pending: { resolve?: (response: ConsentResponse) => void } = {}

  const respond = (response: ConsentResponse): void => {
    pending.resolve?.(response)
    pending.resolve = undefined
  }

  const request = (content: string): Promise<ConsentResponse> => {
    respond('declined')
    document.value = content
    return new Promise((resolve) => {
      pending.resolve = resolve
    })
  }

  onScopeDispose(() => respond('declined'))

  return { document, request, respond }
}
