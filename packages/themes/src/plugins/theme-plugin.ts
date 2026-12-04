/** A plugin entry point that registers a single API Reference theme. */
export type ThemePlugin = () => {
  name: string
  extensions: []
  themes: { slug: string; name: string; theme: string }[]
}
