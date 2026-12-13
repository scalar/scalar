import { useResizeObserver } from '@vueuse/core'
import { type Ref, ref, watch } from 'vue'

/** Track whether a text scroller needs to be reachable by keyboard. */
export const useHorizontalOverflow = (element: Readonly<Ref<HTMLElement | null>>, text: () => string) => {
  const overflows = ref(false)
  const measure = (): void => {
    const scroller = element.value
    overflows.value = scroller !== null && scroller.scrollWidth > scroller.clientWidth
  }

  useResizeObserver(element, measure)
  watch([element, text], measure, { flush: 'post' })
  return overflows
}
