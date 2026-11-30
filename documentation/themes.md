# Themes

You don't like the color scheme? We've prepared some themes for you:

* `alternate`
* `default`
* `moon`
* `purple`
* `solarized`
* `bluePlanet`
* `saturn`
* `kepler`
* `mars`
* `deepSpace`
* `laserwave`
* `halloween`

Just pass the theme name to your [API Reference configuration](configuration.md):

```javascript
{
  theme: 'moon'
}
```

> [!NOTE]
> The `default` theme is … the default theme.
> If you want to make sure **no** theme is applied, pass `none`.

Wow, still nothing that fits your brand? Bring your own stylesheet as a [custom theme](#custom-themes), or reach out to <support@scalar.com> and we'll make you a custom theme, just for you.

## Custom Themes

A custom theme is a stylesheet you host yourself. Add it to `customThemes` and select it with `theme`, like a built-in theme:

```javascript
{
  theme: 'my-brand',
  customThemes: [
    {
      slug: 'my-brand',
      name: 'My Brand',
      url: '/themes/my-brand.css',
      // The built-in theme to start from, `default` if you leave it out
      extends: 'default',
    },
  ],
}
```

The stylesheet is imported into the `scalar-theme` [cascade layer](#how-scalar-css-layers-work), after the theme it extends. So it only needs the variables it changes, everything else comes from the base theme, and `customCss` still overrides it:

```css
/* my-brand.css */
.light-mode {
  --scalar-color-accent: #c2410c;
  --scalar-background-accent: #c2410c1f;
}
.dark-mode {
  --scalar-color-accent: #fb923c;
  --scalar-background-accent: #fb923c1f;
}
```

Integrations that forward the API Reference configuration accept custom themes as JSON. In FastAPI, pass the slug as `theme` and the list through `overrides={"customThemes": [...]}`. The .NET, Java, and Django Ninja configuration APIs currently support built-in presets only.

The developer tools list custom themes next to the built-in themes.

A few things to know:

* The stylesheet URL can be absolute or relative to the page and must be nonempty.
* If an integration page supplies its own default theme and loads API Reference from a CDN, update the integration package and the CDN bundle before using developer tools to preview linked themes. Older integration packages can keep their default colors during previews.
* If your site has a Content Security Policy, its `style-src` has to allow the stylesheet.
* Use a unique kebab-case slug such as `my-brand`. Built-in theme names take precedence. If entries share a slug, Scalar uses the first one with a stylesheet URL.
* If `theme` names a custom theme that is not configured, the `default` theme is used and a warning is logged.
* The stylesheet runs with the same trust as the page, so only link stylesheets you control.

## Layouts

We support two layouts at the moment, a `modern` layout (the default) and a Swagger UI inspired
`classic` layout (we jazzed it up a bit though).

![layouts](https://github.com/scalar/scalar/assets/6374090/a28b89e0-8d3b-477f-a02f-bcf39f7830f0)

## Custom Styling

Set `--scalar-code-line-height` on a code component or an ancestor to customize code line spacing. Code blocks and direct users of `@scalar/highlight/compat/code.css` default to `1.4`; Markdown fenced code keeps its `1.5` default.

```css
:root {
  --scalar-code-line-height: 1.6;
}
```

Prefer unitless values so spacing scales with the code font size. An `em` value resolves against the `pre` element, which uses the prose font size in Markdown rather than the code font size.

You can pretty much style everything you see.
[Here's an extreme example of what's possible.](https://windows98.apidocumentation.com/)

To get started, overwrite our CSS variables. We won't judge.

```html
<style>
  :root {
    --scalar-font: 'Comic Sans MS', 'Comic Sans', cursive;
    --scalar-font-code: 'Comic Sans MS', 'Comic Sans', cursive;
  }
</style>
```

> [!NOTE]
> By default, we use the system font stack, so no web fonts are downloaded.

If you want to use a different font, for example one from Google Fonts, overwrite the `--scalar-font` and `--scalar-font-code` CSS variables. You will also need to provide the source of your new font, which can be local or served over the network.

Here is an example of how to use the `Roboto` font from Google Fonts with the CDN API reference.

```html
<!doctype html>
<html>
  <head>
    <!-- Link to the font on Google -->
    <link
      href="https://fonts.googleapis.com/css2?family=Roboto"
      rel="stylesheet" />
    <!-- Overwrite the scalar font variable -->
    <style>
      :root {
        --scalar-font: 'Roboto', sans-serif;
        --scalar-font-code: 'Roboto', sans-serif;
      }
    </style>
  </head>
  <body>
    <!-- Pass the custom configuration object -->
    <script>
      var configuration = {
        theme: 'kepler',
      }
    </script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>
```

You can [use all variables](https://github.com/scalar/scalar/blob/main/packages/themes/src/base/variables.css) as well as overwrite the color theme.

To build your own color themes, overwrite the night mode and day mode variables.
Here are some basic variables to get you started:

![basic-scalar-variables](https://github.com/scalar/scalar/assets/6374090/f49256c4-4623-4797-87a1-24bdbc9b17fd)

```html
<style>
  .light-mode {
    --scalar-color-1: #121212;
    --scalar-color-2: rgba(0, 0, 0, 0.6);
    --scalar-color-3: rgba(0, 0, 0, 0.4);
    --scalar-color-accent: #0a85d1;
    --scalar-background-1: #fff;
    --scalar-background-2: #f6f5f4;
    --scalar-background-3: #f1ede9;
    --scalar-background-accent: #5369d20f;
    --scalar-border-color: rgba(0, 0, 0, 0.08);
  }
  .dark-mode {
    --scalar-color-1: rgba(255, 255, 255, 0.81);
    --scalar-color-2: rgba(255, 255, 255, 0.443);
    --scalar-color-3: rgba(255, 255, 255, 0.282);
    --scalar-color-accent: #8ab4f8;
    --scalar-background-1: #202020;
    --scalar-background-2: #272727;
    --scalar-background-3: #333333;
    --scalar-background-accent: #8ab4f81f;
  }
</style>
```

Or get more advanced by styling our sidebar!

![scalar-sidebar-variables](https://github.com/scalar/scalar/assets/6374090/5b1f0211-5c09-4092-a882-03d8241ad428)

```html
<style>
  .light-mode .sidebar {
    --scalar-sidebar-background-1: var(--scalar-background-1);
    --scalar-sidebar-item-hover-color: currentColor;
    --scalar-sidebar-item-hover-background: var(--scalar-background-2);
    --scalar-sidebar-item-active-background: var(--scalar-background-2);
    --scalar-sidebar-border-color: var(--scalar-border-color);
    --scalar-sidebar-color-1: var(--scalar-color-1);
    --scalar-sidebar-color-2: var(--scalar-color-2);
    --scalar-sidebar-color-active: var(--scalar-color-2);
    --scalar-sidebar-search-background: var(--scalar-background-2);
    --scalar-sidebar-search-border-color: var(--scalar-border-color);
    --scalar-sidebar-search-color: var(--scalar-color-3);
  }
  .dark-mode .sidebar {
    --scalar-sidebar-background-1: var(--scalar-background-1);
    --scalar-sidebar-item-hover-color: currentColor;
    --scalar-sidebar-item-hover-background: var(--scalar-background-2);
    --scalar-sidebar-item-active-background: var(--scalar-background-2);
    --scalar-sidebar-border-color: var(--scalar-border-color);
    --scalar-sidebar-color-1: var(--scalar-color-1);
    --scalar-sidebar-color-2: var(--scalar-color-2);
    --scalar-sidebar-color-active: var(--scalar-color-2);
    --scalar-sidebar-search-background: var(--scalar-background-2);
    --scalar-sidebar-search-border-color: var(--scalar-border-color);
    --scalar-sidebar-search-color: var(--scalar-color-3);
  }
</style>
```

### Targeting sidebar parts

When variables aren't enough, the sidebar has stable class names and data attributes you can select on. Use these rather than the utility classes you'll see in the markup, since those can change in any release.

| Selector                             | Targets                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| `.scalar-sidebar-items`              | A list of sidebar entries                                                     |
| `.scalar-sidebar-button`             | A sidebar entry's link or button                                              |
| `.scalar-sidebar-search-shortcut`    | The keyboard shortcut hint in the search button                               |
| `.scalar-sidebar-nested-items`       | An entry that opens a nested list in place of the current one                 |
| `.scalar-sidebar-nested-items-panel` | The layer the nested list is drawn in, on top of the list it opened from      |
| `[data-open]`                        | Set on `.scalar-sidebar-nested-items` while its nested list is open           |
| `[data-nested-open]`                 | Set on `.scalar-sidebar-items` while a nested list inside it is open          |

The `group/nested-items-open` class is deprecated. Use `.scalar-sidebar-nested-items[data-open]` instead.

```html
<style>
  /* Hide the search shortcut hint */
  .scalar-sidebar-search-shortcut {
    display: none;
  }
</style>
```

### Syntax highlighting

Code blocks take their colors from a set of `--scalar-code-*` variables, one for each kind of token. By default they're derived from the theme's hues (`--scalar-color-purple`, `--scalar-color-blue` and so on), darkened on light backgrounds and lightened on dark ones so small code stays readable. Change a hue and the code colors built on it follow.

To give code its own palette without touching the rest of the theme, set the variables directly:

| Variable                    | Colors                                                | Default                       |
| --------------------------- | ----------------------------------------------------- | ----------------------------- |
| `--scalar-code-keyword`     | Keywords such as `const` and `return`, HTML tag names | Purple                        |
| `--scalar-code-string`      | Strings and regular expressions                       | Blue                          |
| `--scalar-code-number`      | Numbers and literals such as `true` and `null`        | Orange                        |
| `--scalar-code-function`    | Function names, where they're declared and called     | Orange                        |
| `--scalar-code-builtin`     | Built-ins and decorators                              | Blue                          |
| `--scalar-code-type`        | Class and type names                                  | Navy, close to the text color |
| `--scalar-code-parameter`   | Function parameters                                   | Red                           |
| `--scalar-code-property`    | Object keys, member access and attribute names        | Green                         |
| `--scalar-code-comment`     | Comments                                              | `--scalar-color-2`            |
| `--scalar-code-punctuation` | Brackets, commas and operators                        | `--scalar-color-2`            |
| `--scalar-code-addition`    | Added lines in diffs                                  | Green                         |
| `--scalar-code-deletion`    | Removed lines in diffs                                | Red                           |

Set them on `.light-mode` and `.dark-mode` separately, since a color that reads well on white rarely works on a dark background. Any variable you leave out keeps its default.

Make sure your styles load after Scalar's, for example with the `customCss` option or a `<style>` tag placed after the API Reference. If part of your page switches modes (a `.dark-mode` area inside `.light-mode`, or the reverse), also target `.light-mode .dark-mode` and `.dark-mode .light-mode`, since the theme sets the defaults there too.

```html
<style>
  .light-mode {
    --scalar-code-keyword: #8b3fd9;
    --scalar-code-string: #0b6e99;
    --scalar-code-comment: #6b7280;
  }
  .dark-mode {
    --scalar-code-keyword: #c792ea;
    --scalar-code-string: #89ddff;
    --scalar-code-comment: #8b949e;
  }
</style>
```

Themes can set these too. The `moon` theme sets its own values so code stays readable on its tinted backgrounds.

## Embedding with CSS Frameworks

When you embed the Scalar API Reference in an existing application that already has its own CSS (for example, a project using Tailwind), Scalar's styles may interact with your application's styles. This section explains how Scalar's CSS is structured and how to make sure everything works together.

### How Scalar CSS Layers Work

Scalar uses [CSS cascade layers](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer) to organize its styles and to make them easy to override.

| Layer | Purpose |
|-------|---------|
| `scalar-base` | Core CSS variables and the default theme |
| `scalar-theme` | Theme-specific overrides (for example, the `moon` or `kepler` themes) |
| `scalar-config` | Configurable layout variables used by the API Reference component |

Layers defined earlier in the layer order have *lower* cascade priority. Any styles outside of these layers will override them, which makes it easy to customize.

The layer order is declared at the top of the Scalar theme stylesheet:

```css
@layer scalar-base, scalar-theme;
```

This works great on a standalone page, but when you embed the API Reference alongside another CSS framework that also uses `@layer`, you need to tell the browser the order of *all* layers so they don't conflict.

### Tailwind CSS

We love Tailwind and use it extensively in the API References. Where possible we've isolated our Tailwind styles and layers inside the API References to avoid conflicts with consuming projects that use Tailwind.

Tailwind CSS v4 introduced its own set of cascade layers (`theme`, `base`, `components`, `utilities`). When Scalar's styles and Tailwind's styles are both on the page, the browser determines layer priority based on [whichever `@layer` declaration it encounters first](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@layer).

If the ordering is not explicitly set, Scalar's layers may end up with *higher* priority than Tailwind's `utilities` layer. This can cause Scalar CSS variables (like `--leading-normal` or `--ease-in`) and other properties to override your Tailwind utility classes.

**The fix:** Declare the full layer order yourself, *before* importing Tailwind, so that Tailwind's layers always win over Scalar's layers.

In your main CSS file (for example, `src/index.css` or `src/app.css`):

```css
/* Set the layer order: Scalar layers first (lowest priority), then Tailwind layers (highest priority) */
@layer scalar-base, scalar-theme, scalar-config, theme, base, components, utilities;

/* Then import Tailwind as normal */
@import "tailwindcss";
```

This ensures that Tailwind's `utilities` layer has the highest cascade priority and your utility classes always take effect.

> [!NOTE]
> The `@layer` declaration above must come **before** `@import "tailwindcss"` in your CSS file. Tailwind v4 sets its own layer order [when it's imported](https://github.com/tailwindlabs/tailwindcss/blob/main/packages/tailwindcss/index.css), so you need to declare yours first to take precedence.

### Global HTML and Body Styles

In addition to being embeddable in an existing page, the API Reference is designed to work as a standalone page with no other CSS reset or normalize stylesheet. To support this, Scalar includes a small set of global rules on `html` and `body` (for example, `line-height`, `background-color`).

These rules are intentionally minimal and easy to override. If you set the CSS layer order as described above, Tailwind's preflight will automatically override most of these. For any remaining properties (like `background-color`), you can override them in your own CSS:

```css
body {
  background-color: var(--color-slate-900);
}
```

### Matching Scalar Colors to Your Theme

To make the API Reference blend in with the rest of your application, you can map Scalar's CSS variables to your own design tokens. For example, with Tailwind CSS:

```css
:root {
  --scalar-background-1: var(--color-slate-900);
  --scalar-background-2: var(--color-slate-800);
  --scalar-color-1: var(--color-white);
  --scalar-color-accent: var(--color-indigo-600);
}
```

See the full list of [available CSS variables](https://github.com/scalar/scalar/blob/main/packages/themes/src/base/variables.css).

### Other CSS Frameworks

If you use a different CSS framework that also relies on `@layer`, the same principle applies: declare the full layer order before any imports, with Scalar's layers listed first (lowest priority) and your framework's layers listed last (highest priority).

For frameworks that do not use `@layer`, Scalar's layered styles will naturally have lower priority than unlayered styles, so no additional configuration is needed.

## Fixed and sticky headers

If your site has a fixed or sticky header above Scalar, register it with `data-scalar-scroll-header`. Scalar measures registered headers when scrolling to operations and models so the selected content remains visible. Scalar's own mobile header and sticky breadcrumb bar register automatically.

```html
<header data-scalar-scroll-header style="position: fixed; top: 0; left: 0; right: 0; height: 60px">
  Site navigation
</header>
```

Register each bar separately when headers are stacked. Only visible fixed or sticky headers that overlap the target horizontally and form a continuous region at the top of its scroll container contribute to the offset. Unregistered elements, such as decorative backgrounds, are ignored. Existing `scroll-margin-top` values are preserved.
