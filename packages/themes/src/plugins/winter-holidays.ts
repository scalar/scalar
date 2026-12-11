import type { ThemePlugin } from './theme-plugin.js'
import theme from './winter-holidays.css?inline'

/** Register the winter-holidays theme with API Reference. */
const plugin: ThemePlugin = () => ({
  name: 'winter-holidays',
  extensions: [],
  themes: [{ slug: 'winter-holidays', name: 'Winter Holidays', theme }],
})

export default plugin
