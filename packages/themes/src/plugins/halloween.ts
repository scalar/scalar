import theme from './halloween.css?inline'
import type { ThemePlugin } from './theme-plugin.js'

/** Register Halloween with API Reference. */
const plugin: ThemePlugin = () => ({
  name: 'halloween',
  extensions: [],
  themes: [{ slug: 'halloween', name: 'Halloween', theme }],
})

export default plugin
