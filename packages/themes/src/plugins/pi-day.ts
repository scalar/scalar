import theme from './pi-day.css?inline'
import type { ThemePlugin } from './theme-plugin.js'

/** Register the pi-day theme with API Reference. */
const plugin: ThemePlugin = () => ({
  name: 'pi-day',
  extensions: [],
  themes: [{ slug: 'pi-day', name: 'Pi Day', theme }],
})

export default plugin
