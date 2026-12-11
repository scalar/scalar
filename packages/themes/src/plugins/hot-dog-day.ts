import theme from './hot-dog-day.css?inline'
import type { ThemePlugin } from './theme-plugin.js'

/** Register the hot-dog-day theme with API Reference. */
const plugin: ThemePlugin = () => ({
  name: 'hot-dog-day',
  extensions: [],
  themes: [{ slug: 'hot-dog-day', name: 'Hot Dog Day', theme }],
})

export default plugin
