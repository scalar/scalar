<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import { ScalarModal, useModal } from '@scalar/components/modal'
import { isObject } from '@scalar/helpers/object/is-object'
import { safeRun } from '@scalar/helpers/types/safe-run'
import { ScalarIconFileText } from '@scalar/icons'
import { computed, useId, watch } from 'vue'

import { URLS } from '@/consts/urls'
import { useUploadConsentLocalization } from '@/localization/upload-consent'
import { useState } from '@/state/state'

const { uploadConsent, uploadState, terms, mode } = useState()
const { translate } = useUploadConsentLocalization()
const modal = useModal()
const descriptionId = useId()
const confirm = (): void => {
  if (mode === 'preview') {
    terms.accept()
  }
  uploadConsent.respond('accepted')
}
const info = computed(() => {
  const result = safeRun<unknown>(() =>
    JSON.parse(uploadConsent.document.value),
  )
  const data =
    result.ok && isObject(result.data) && isObject(result.data.info)
      ? result.data.info
      : {}
  return {
    title:
      typeof data.title === 'string' && data.title
        ? data.title
        : translate('agentUploadConsent.fallbackDocumentTitle'),
    version: typeof data.version === 'string' ? data.version : '',
  }
})

const links = computed<
  Record<string, { label: string; href: string } | undefined>
>(() => ({
  '{scalar}': { label: 'Scalar', href: 'https://scalar.com' },
  '{terms}': {
    label: translate('agentUploadConsent.terms'),
    href: URLS.TERMS_AND_CONDITIONS,
  },
  '{privacyPolicy}': {
    label: translate('agentUploadConsent.privacyPolicy'),
    href: URLS.PRIVACY_POLICY,
  },
}))

const paragraphs = computed(() => {
  const messages = [
    {
      id: descriptionId,
      text: translate('agentUploadConsent.description'),
    },
  ]
  if (mode === 'preview' && !terms.accepted.value) {
    messages.push({
      id: '',
      text: translate('agentUploadConsent.agreement'),
    })
  }
  return messages.map(({ id, text }) => ({
    id,
    parts: text
      .split(/(\{scalar\}|\{terms\}|\{privacyPolicy\})/)
      .map((part) => ({ text: part, link: links.value[part] })),
  }))
})

watch(
  () => uploadState.value?.type === 'awaiting-consent',
  (pending) => (pending ? modal.show() : modal.hide()),
  { immediate: true },
)
</script>

<template>
  <ScalarModal
    :aria-describedby="descriptionId"
    bodyClass="overflow-y-auto"
    size="xs"
    :state="modal"
    :title="translate('agentUploadConsent.title')"
    @close="uploadConsent.respond('declined')">
    <div class="text-sm leading-relaxed">
      <div class="text-c-2 mb-3 flex items-start gap-2">
        <ScalarIconFileText
          aria-hidden="true"
          class="mt-0.5 size-4 shrink-0" />
        <span class="min-w-0 break-words">
          <span class="text-c-1 font-medium">{{ info.title }}</span>
          <span
            v-if="info.version"
            class="ml-2"
            >{{ info.version }}</span
          >
        </span>
      </div>
      <p
        v-for="paragraph in paragraphs"
        :id="paragraph.id || undefined"
        :key="paragraph.id"
        class="text-c-2"
        :class="{ 'mt-2': !paragraph.id }">
        <template
          v-for="(part, index) in paragraph.parts"
          :key="index">
          <a
            v-if="part.link"
            class="underline"
            :href="part.link.href"
            rel="noopener noreferrer"
            target="_blank">
            {{ part.link.label }}
          </a>
          <template v-else>{{ part.text }}</template>
        </template>
      </p>
      <div class="mt-5 flex flex-wrap justify-end gap-2">
        <ScalarButton
          autofocus
          variant="outlined"
          @click="uploadConsent.respond('declined')">
          {{ translate('agentUploadConsent.cancel') }}
        </ScalarButton>
        <ScalarButton @click="confirm">
          {{ translate('agentUploadConsent.confirm') }}
        </ScalarButton>
      </div>
    </div>
  </ScalarModal>
</template>
