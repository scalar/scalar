import { type ComponentPublicInstance, type ShallowRef, nextTick, onMounted } from 'vue'

/**
 * Stops the tooltip of an icon button from describing the button, for a tooltip that only repeats
 * the name of the button.
 *
 * ScalarIconButton points `aria-describedby` at its tooltip. When the button already carries the
 * same words as its name, a screen reader reads them twice on focus: "Copy as Markdown, button,
 * Copy as Markdown". The tooltip itself stays, for the pointer and for the keyboard.
 *
 * TODO: Remove this once ScalarIconButton gives itself a name and no longer describes itself with it.
 *
 * @param button - The template ref of the ScalarIconButton.
 */
export const useTooltipWithoutDescription = (button: Readonly<ShallowRef<ComponentPublicInstance | null>>): void => {
  onMounted(async () => {
    // The tooltip registers with the button right after the components are mounted, not before
    await nextTick()

    const element: unknown = button.value?.$el

    if (element instanceof HTMLElement) {
      element.removeAttribute('aria-describedby')
    }
  })
}
