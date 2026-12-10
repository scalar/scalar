import { useToasts } from '@scalar/use-toasts'
import { onMounted } from 'vue'

import { useState } from '@/state/state'

export function useAgentKeyDocuments() {
  const { api, addDocument, mode, getAgentKey, agentKeyDocumentsReady } = useState()
  const { toast } = useToasts()

  onMounted(async () => {
    if (mode !== 'full' || !getAgentKey) {
      return
    }

    // A failed initial load keeps auto-send disabled for this chat session so the user can review the draft and send it manually.
    const keyDocumentsResult = await api.getKeyDocuments()

    if (!keyDocumentsResult.success) {
      toast('Failed to fetch your API description. The Agent key may be invalid.', 'error')
      return
    }

    const documents = await Promise.allSettled(
      keyDocumentsResult.data.documents.map(({ namespace, slug }) =>
        addDocument({ namespace, slug, removable: false }),
      ),
    )
    agentKeyDocumentsReady.value = documents.every((document) => document.status === 'fulfilled')
  })
}
