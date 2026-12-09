/**
 * The name assistive technology announces for a control: its `aria-label`, or else its text without the
 * parts that are hidden from it. jsdom builds no accessibility tree, so this stands in for a query by role
 * and name.
 */
export const accessibleName = (element: Element): string => {
  const label = element.getAttribute('aria-label')
  if (label) {
    return label
  }

  const announced = element.cloneNode(true) as Element
  announced.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())

  return (announced.textContent ?? '').replace(/\s+/g, ' ').trim()
}
