import type { ThemePlugin } from './theme-plugin.js'
import theme from './valentines-day.css?inline'

/** Register the valentines-day theme with API Reference. */
const plugin: ThemePlugin = () => ({
  name: 'valentines-day',
  extensions: [],
  themes: [{ slug: 'valentines-day', name: "Valentine's Day", theme }],
})

export default plugin
