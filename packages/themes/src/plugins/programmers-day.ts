import theme from './programmers-day.css?inline'
import type { ThemePlugin } from './theme-plugin.js'

/** Register the programmers-day theme with API Reference. */
const plugin: ThemePlugin = () => ({
  name: 'programmers-day',
  extensions: [],
  themes: [{ slug: 'programmers-day', name: "Programmer's Day", theme }],
})

export default plugin
