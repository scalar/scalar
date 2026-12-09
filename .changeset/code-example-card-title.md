---
'@scalar/blocks': minor
---

Add an optional `title` prop to `CodeExample`. A titled card shows the title in its header in place of the method and the `header` slot, with the request example picker beside it. On a narrow card, the controls at the end of the header, such as the client picker, move onto a line of their own instead of squeezing the title. A `header-actions` slot puts content at the end of the header, before the client picker, with a line between them. The card leaves itself out when it has no code to show, for example for a webhook without a payload, and the new `update:rendered` event says whether a card renders, so a layout can show elsewhere what the header would have held.
