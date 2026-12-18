<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import { ScalarDropdown, ScalarDropdownItem } from '@scalar/components/dropdown'
import {
  ScalarIconArrowUpRight,
  ScalarIconCaretDown,
  ScalarIconOpenAiLogo,
} from '@scalar/icons'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import {
  computed,
  nextTick,
  onMounted,
  ref,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
  type Component,
  type ComponentPublicInstance,
} from 'vue'

import { toLanguageTag, useLocalization } from '@/features/localization'
import ClaudeIcon from '@/features/operation-actions/icons/ClaudeIcon.vue'
import CursorIcon from '@/features/operation-actions/icons/CursorIcon.vue'
import VscodeIcon from '@/features/operation-actions/icons/VscodeIcon.vue'
import {
  getMcpInstallLinks,
  type McpServer,
} from '@/features/operation-actions/mcp-install'
import {
  getPublicDocumentUrl,
  makeOperationPrompt,
  OPEN_IN_TARGETS,
} from '@/features/operation-actions/open-in'

/** One link of the menu. */
type MenuLink = {
  id: string
  /** The name of the app, as it goes into the translated label. */
  app: string
  icon: Component
  href: string
}

const {
  document,
  hideAiLinks = false,
  method,
  path,
  isWebhook = false,
  mcp,
  prompt,
} = defineProps<{
  /** The OpenAPI document the operation belongs to. The apps are pointed at where it was loaded from. */
  document?: OpenApiDocument
  /** Hide the links that send an operation prompt to a third-party app. */
  hideAiLinks?: boolean
  /**
   * The prompt the apps open with, from a host that publishes a page of its own for the operation.
   * Without it they are pointed at the document. It goes to every app in the menu, so it must name
   * nothing private: the host owns what it points at.
   */
  prompt?: string
  /** The HTTP method of the operation. */
  method: string
  /** The path of the operation, or the name of the webhook. */
  path: string
  /** Whether the operation is a webhook. */
  isWebhook?: boolean
  /** The MCP server from the configuration of the reference, if it has one. */
  mcp?: {
    name?: string
    url?: string
    disabled?: boolean
  }
}>()

const { translate, locale, direction } = useLocalization()

/** The marks stacked on the button. They hint at what is in the menu and are not read out. */
const STACK_ICONS: Component[] = [ClaudeIcon, ScalarIconOpenAiLogo, CursorIcon]
const MCP_STACK_ICONS: Component[] = [CursorIcon, VscodeIcon]

/** The keys that open a menu from its button, as ScalarDropdown reads them. */
const MENU_KEYS = ['ArrowDown', 'ArrowUp', 'Enter', ' ']

/**
 * The menu is teleported to the body, out of the element that carries the language and direction of
 * the reference, so it takes them itself. Only the menu reads this, so a button that was never used
 * does not.
 */
const lang = computed<string>(() => toLanguageTag(locale.value))

/**
 * What a relative source is resolved against: the base URL of the page, which is how the browser
 * resolved it when it fetched the document.
 *
 * A server rendering the reference does not know that address. So it stays empty until the
 * component is mounted, and the server and the first render in the browser agree.
 */
const baseUrl = shallowRef<string>()

onMounted(() => {
  // The global, spelled out: `document` is the OpenAPI document in here.
  baseUrl.value = window.document.baseURI
})

/**
 * The URL an app outside the visitor's machine can read the document from, if there is one.
 *
 * The store records an absolute source for a document it fetched, and that needs no base URL: the
 * button is there from the first render and never renders a second time. Only a relative source
 * has to wait for the page.
 */
const documentUrl = computed<string | undefined>(() =>
  getPublicDocumentUrl(
    document?.['x-scalar-original-source-url'],
    baseUrl.value,
  ),
)

/** The configured MCP server, with a name an editor can list it under. */
const mcpServer = computed<McpServer | undefined>(() =>
  mcp?.url && !mcp.disabled
    ? { name: mcp.name || document?.info?.title || 'API', url: mcp.url }
    : undefined,
)

/** An app needs either a prompt from the host or a public URL for the document. */
const hasAiLinks = computed<boolean>(
  () => !hideAiLinks && Boolean(prompt || documentUrl.value),
)

/** Whether there is anything to offer. The button and its menu are only there while there is. */
const hasMenu = computed<boolean>(() => hasAiLinks.value || !!mcpServer.value)

/**
 * The links of the menu are only read by the menu, and the menu only exists while it is open. A
 * page can show hundreds of operations, so a closed menu must not build a prompt and five URLs for
 * each of them.
 */
const appLinks = computed<MenuLink[]>(() => {
  if (!hasAiLinks.value) {
    return []
  }

  const text =
    prompt ||
    (documentUrl.value
      ? makeOperationPrompt({
          documentUrl: documentUrl.value,
          method,
          path,
          isWebhook,
        })
      : undefined)

  if (!text) {
    return []
  }

  return OPEN_IN_TARGETS.map((target) => ({
    id: target.id,
    app: target.name,
    icon: target.icon,
    href: target.makeUrl(text),
  }))
})

const mcpLinks = computed<MenuLink[]>(() => {
  if (!mcpServer.value) {
    return []
  }

  const links = getMcpInstallLinks(mcpServer.value)

  return [
    { id: 'cursor', app: 'Cursor', icon: CursorIcon, href: links.cursor },
    { id: 'vscode', app: 'VS Code', icon: VscodeIcon, href: links.vscode },
  ]
})

/** A page has one menu per operation, so the button and the heading of the MCP group need ids of their own. */
const buttonId = useId()
const mcpHeadingId = useId()

const buttonRef = useTemplateRef<ComponentPublicInstance>('button')

/**
 * The element the menu is placed against and listens on.
 *
 * Not its id: two references on one page can be given the same prefix for their ids, and a lookup by
 * id would bind the menu of the second one to the button of the first. And not the element that was
 * clicked either, because the button is created again when the source of the document comes and goes,
 * and the menu would stay on the old one.
 */
const buttonElement = computed<HTMLElement | undefined>(
  () => buttonRef.value?.$el,
)

/** Whether the menu is open. ScalarDropdown owns the state once it exists, the button reads it. */
const isOpen = ref<boolean>(false)

/**
 * Whether the dropdown has been created.
 *
 * A dropdown is not free while it is closed: it positions itself against the button, and it
 * listens to every click and every press on the page to know when to close. A page can show
 * hundreds of operations and nearly none of their menus is ever opened, so the dropdown is only
 * created the first time the button is pressed or focused. Until then the button says what the
 * dropdown would have said for it: that it opens a menu, and that the menu is closed.
 */
const isDropdownCreated = ref<boolean>(false)

/*
 * The button and the dropdown go away together when there is nothing left to offer, for example
 * when the document moves to an address no app can reach, but their state stays in here. So it
 * goes with them: a menu that was open would otherwise open again by itself beside the button
 * that comes back, and a dropdown would be created for a button nobody has used yet.
 */
watch(hasMenu, (value) => {
  if (!value) {
    isOpen.value = false
    isDropdownCreated.value = false
  }
})

/**
 * Creates the dropdown when the button is pressed or focused, which comes before its click or key.
 * By then the dropdown listens on the button itself, so it opens the menu, moves the focus into it
 * and picks its first or last item exactly as it does for every later use.
 */
const createDropdown = (): void => {
  isDropdownCreated.value = true
}

/**
 * Opens the menu for a click or key that came without a press or focus first, for example from a
 * screen reader that activates the button directly, or on a button focused before the page was ready.
 * The dropdown is created open, and the focus moves into the menu the button now controls.
 *
 * The event is not sent again: a second one would reach every listener on the page, analytics
 * included, which would count the first use twice.
 */
const openDropdown = async (
  event: MouseEvent | KeyboardEvent,
): Promise<void> => {
  if (isDropdownCreated.value) {
    return
  }

  if (event instanceof KeyboardEvent) {
    if (!MENU_KEYS.includes(event.key)) {
      return
    }

    // Enter and Space would also click the button, which would close the menu they just opened.
    event.preventDefault()
  }

  createDropdown()
  isOpen.value = true
  await nextTick()

  // The dropdown names its menu on the button once it is open. The button may have gone meanwhile.
  const button = buttonElement.value
  const menuId = button?.getAttribute('aria-controls')
  if (button && menuId) {
    // Not scrolled to, since the menu may not be in place yet
    button.ownerDocument.getElementById(menuId)?.focus({ preventScroll: true })
  }
}
</script>

<template>
  <template v-if="hasMenu">
    <ScalarButton
      :id="buttonId"
      ref="button"
      :aria-expanded="isOpen"
      aria-haspopup="menu"
      class="operation-open-in-button operation-action"
      size="sm"
      variant="ghost"
      @click="openDropdown"
      @focus="createDropdown"
      @keydown="openDropdown"
      @pointerdown="createDropdown">
      <span
        aria-hidden="true"
        class="operation-open-in-stack">
        <span
          v-for="(icon, index) in hasAiLinks ? STACK_ICONS : MCP_STACK_ICONS"
          :key="index"
          class="operation-open-in-stack-icon">
          <component
            :is="icon"
            class="operation-open-in-stack-mark" />
        </span>
      </span>
      <span class="operation-open-in-label">
        {{
          hasAiLinks ? translate('actions.openIn') : translate('mcp.connect')
        }}
      </span>
      <ScalarIconCaretDown class="operation-open-in-caret" />
    </ScalarButton>
    <ScalarDropdown
      v-if="isDropdownCreated"
      v-model:open="isOpen"
      :dir="direction"
      :lang
      placement="bottom-end"
      :target="buttonElement"
      teleport>
      <template #items>
        <div
          v-if="appLinks.length"
          :aria-label="translate('actions.openIn')"
          class="operation-open-in-group"
          role="group">
          <ScalarDropdownItem
            is="a"
            v-for="link in appLinks"
            :key="link.id"
            class="operation-open-in-item"
            :href="link.href"
            rel="noopener noreferrer"
            target="_blank">
            <component
              :is="link.icon"
              aria-hidden="true"
              class="operation-open-in-item-icon" />
            <span class="operation-open-in-item-title">
              {{ translate('actions.openInApp', { app: link.app }) }}
            </span>
            <ScalarIconArrowUpRight class="operation-open-in-item-outlink" />
          </ScalarDropdownItem>
        </div>
        <div
          v-if="mcpLinks.length"
          :aria-labelledby="mcpHeadingId"
          class="operation-open-in-group"
          role="group">
          <div
            :id="mcpHeadingId"
            class="operation-open-in-group-label">
            MCP
          </div>
          <ScalarDropdownItem
            is="a"
            v-for="link in mcpLinks"
            :key="link.id"
            class="operation-open-in-item"
            :href="link.href"
            rel="noopener noreferrer"
            target="_blank">
            <component
              :is="link.icon"
              aria-hidden="true"
              class="operation-open-in-item-icon" />
            <span class="operation-open-in-item-title">
              {{ translate('mcp.installIn', { app: link.app }) }}
            </span>
            <ScalarIconArrowUpRight class="operation-open-in-item-outlink" />
          </ScalarDropdownItem>
        </div>
      </template>
    </ScalarDropdown>
  </template>
</template>

<style scoped>
/*
 * The button borrows the look of the page actions in the sticky header of Scalar Docs: no border,
 * app icons in overlapping circles, then the label and a caret.
 *
 * Two classes on purpose. ScalarButton sets its padding and background with utilities, and those
 * are nested in `.scalar-app`, so a single class would tie with them and the order of the style
 * sheets would decide.
 */
.operation-action.operation-open-in-button {
  gap: 2px;
  height: 32px;
  padding-block: 0;
  padding-inline-start: 4px;
  white-space: nowrap;
}

/* Focused or open, the label reads as it does under the pointer, where the button darkens it. */
.operation-action.operation-open-in-button:is(:hover, :focus-visible),
.operation-action.operation-open-in-button[aria-expanded='true'] {
  background-color: var(--scalar-background-2);
  color: var(--scalar-color-1);
}

.operation-open-in-stack {
  display: flex;
  flex-shrink: 0;
  margin-inline-end: 6px;
}

.operation-open-in-stack-icon {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--scalar-background-1);
  box-shadow: inset 0 0 0 var(--scalar-border-width) var(--scalar-border-color);
  color: var(--scalar-color-1);
  transition:
    background 0.2s,
    box-shadow 0.2s;
}

/* A logical margin, so the circles also overlap the right way round in right-to-left. */
.operation-open-in-stack-icon + .operation-open-in-stack-icon {
  margin-inline-start: -8px;
}

/* The circles follow the button, or they would stay behind as lighter discs on its hover color. */
.operation-open-in-button:is(:hover, :focus-visible)
  .operation-open-in-stack-icon,
.operation-open-in-button[aria-expanded='true'] .operation-open-in-stack-icon {
  background: var(--scalar-background-2);
  box-shadow: inset 0 0 0 var(--scalar-border-width)
    color-mix(in srgb, var(--scalar-border-color), var(--scalar-color-1) 15%);
}

.operation-open-in-stack-mark {
  width: 14px;
  height: 14px;
}

.operation-open-in-caret {
  flex-shrink: 0;
  width: 12px;
  height: 12px;
  margin-inline-start: 4px;
  color: var(--scalar-color-3);
}

/*
 * The menu is teleported out of the operation. These rules still reach it, because everything in
 * the `#items` slot is written in this template and so carries the scope of this component.
 */
.operation-open-in-group + .operation-open-in-group {
  margin-block-start: 4px;
}

/*
 * The heading is small text that names a group, so it takes the second text color: the third one
 * does not reach a contrast of 4.5 to 1 on the menu in the default theme.
 */
.operation-open-in-group-label {
  padding-block: 8px 4px;
  padding-inline: 8px;
  color: var(--scalar-color-2);
  font-size: var(--scalar-micro);
  font-weight: var(--scalar-semibold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

/* Two classes again: the item sets `display` and its padding with utilities of its own. */
.operation-open-in-group .operation-open-in-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-inline: 8px;
}

.operation-open-in-item-icon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
}

.operation-open-in-item-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-align: start;
  text-overflow: ellipsis;
}

.operation-open-in-item-outlink {
  flex-shrink: 0;
  width: 12px;
  height: 12px;
  color: var(--scalar-color-3);
}
</style>
