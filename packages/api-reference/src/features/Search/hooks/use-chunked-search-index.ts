import type { AsyncApiDocument } from '@scalar/types/asyncapi/3.1'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type ShallowRef, effect, effectScope, getCurrentScope, onScopeDispose, ref, shallowRef, watch } from 'vue'

import { type CreateSearchIndexOptions, createSearchIndexBuild } from '../helpers/create-search-index'
import type { FuseData } from '../types'

const SLICE_MS = 8

type SearchInput = {
  document: OpenApiDocument | AsyncApiDocument | undefined
  options: CreateSearchIndexOptions
}

/** Builds while the dialog is open, publishing an index only after every entry is ready. */
export const useChunkedSearchIndex = (getInput: () => SearchInput | undefined): ShallowRef<FuseData[] | undefined> => {
  const index = shallowRef<FuseData[]>()
  const invalidation = ref(0)
  let current: { input: SearchInput; valid: boolean; cancel: () => void } | undefined

  const discard = (): void => {
    current?.cancel()
    current = undefined
    index.value = undefined
  }

  watch(
    [getInput, invalidation],
    ([input]) => {
      if (!input) {
        // A completed index can be reused on reopen unless a dependency changed.
        if (index.value === undefined) {
          discard()
        }
        return
      }
      if (current?.input === input && current.valid) {
        return
      }

      discard()
      const scope = effectScope(true)
      let timer: ReturnType<typeof setTimeout> | undefined
      let channel: MessageChannel | undefined
      let build: ReturnType<typeof createSearchIndexBuild> | undefined

      const closeChannel = (): void => {
        channel?.port1.close()
        channel?.port2.close()
        channel = undefined
      }

      const job = {
        input,
        valid: true,
        cancel: () => {
          clearTimeout(timer)
          closeChannel()
          scope.stop()
        },
      }
      current = job

      const advance = (): void => {
        if (current !== job || !job.valid) {
          return
        }

        // Keep one effect per slice while the index is cached. Together they track all the
        // reads that can invalidate the index, and their scheduler starts a new sliced build.
        scope.run(() =>
          effect(
            () => {
              build ??= createSearchIndexBuild(input.document, input.options)
              if (build.advance(SLICE_MS)) {
                index.value = build.index
                build = undefined
                closeChannel()
              } else {
                // Message tasks yield to the browser without the minimum delay of nested timers.
                if (!channel) {
                  channel = new MessageChannel()
                  channel.port1.onmessage = advance
                }
                channel.port2.postMessage(null)
              }
            },
            {
              scheduler: () => {
                if (current === job && job.valid) {
                  job.valid = false
                  index.value = undefined
                  invalidation.value++
                }
              },
            },
          ),
        )
      }

      timer = setTimeout(advance, 0)
    },
    { immediate: true },
  )

  if (getCurrentScope()) {
    onScopeDispose(discard)
  }
  return index
}
