# Navigation

The navigation configuration defines the structure and content of your documentation sidebar. You can organize your content using pages, API references, groups, and external links to create a clear and intuitive navigation experience for your users.

All navigation is configured within the `navigation.routes` object in your `scalar.config.json` file. Each route is defined by its URL path as the key and a configuration object as the value.

**Example**

```json
// scalar.config.json
{
  "$schema": "https://registry.scalar.com/@scalar/schemas/config",
  "scalar": "2.0.0",
  "navigation": {
    "routes": {
      "/": {
        "title": "Introduction",
        "type": "page",
        "filepath": "docs/introduction.md"
      }
    }
  }
}
```

## Header

The `navigation.header` array defines the items that appear in the top navigation bar of your documentation site. These are typically used for authentication links, external resources, or call-to-action buttons.

The header renders whenever you declare `navigation.header`, and it is where your [logo](site-config.md#logo) appears. To override that, set `header` in your [site layout options](site-config.md#layout), `true` to always show the header or `false` to always hide it. You can also override the header visibility per page in its [layout options](#layout-options).

### Example

```json
// scalar.config.json
{
  "$schema": "https://registry.scalar.com/@scalar/schemas/config",
  "scalar": "2.0.0",
  "navigation": {
    "header": [
      {
        "type": "link",
        "title": "Home",
        "to": "/"
      },
      {
        "type": "link",
        "title": "Log in",
        "align": "end",
        "to": "https://dashboard.scalar.com/login"
      },
      {
        "type": "link",
        "title": "Register",
        "style": "button",
        "icon": "phosphor/regular/user-plus",
        "align": "end",
        "newTab": true,
        "to": "https://dashboard.scalar.com/register"
      }
    ],
    "routes": {
      // ...
    }
  }
}
```

### Alignment

The header lays out in three regions, and each item picks its region with `align`:

| Value             | Where the item sits                                |
| ----------------- | -------------------------------------------------- |
| `start` (Default) | Next to your logo                                  |
| `center`          | In the middle of the header next to the search bar |
| `end`             | At the far end of the header opposite your logo    |

Alignment is a property of top-level items. Items nested inside a [group](#group-dropdowns) ignore the `align` property.

### Item types

The header supports three types of item.

#### Header links

A link to a page on your site or to an external URL.

```json
{
  "type": "link",
  "title": "Log in",
  "align": "end",
  "to": "https://dashboard.scalar.com/login"
}
```

| Property | Type                           | Required | Description                                                                                                                                                                                    |
| -------- | ------------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`   | `"link"`                       | Yes      | Must be `"link"`                                                                                                                                                                               |
| `groups` | `string[]`                     | No       | Show the entry to visitors with a matching group. See [Personalization](personalization.md#filter-navigation).                                                                                 |
| `title`  | `string`                       | Yes      | The display text for the header link                                                                                                                                                           |
| `to`     | `string`                       | Yes      | The route path or URL the link points to                                                                                                                                                       |
| `align`  | `"start" \| "center" \| "end"` | No       | Which region the link sits in (defaults to `"start"`)                                                                                                                                          |
| `style`  | `"text" \| "button"`           | No       | Display style (defaults to `"text"`)                                                                                                                                                           |
| `icon`   | `string`                       | No       | An icon to display next to the link. Accepts a built-in [icon key](../components/icons.mdx#built-in-icons) (Phosphor or Simple Icons) or a [custom URL](../components/icons.mdx#custom-icons). |
| `newTab` | `boolean`                      | No       | Whether to open the link in a new tab (defaults to `false`)                                                                                                                                    |

#### Group dropdowns

A group collects several links into a single dropdown.

```json
{
  "type": "group",
  "title": "Resources",
  "icon": "phosphor/regular/books",
  "children": [
    {
      "type": "link",
      "title": "API Reference",
      "to": "/reference"
    },
    {
      "type": "link",
      "title": "Changelog",
      "to": "/changelog"
    }
  ]
}
```

| Property   | Type                           | Required | Description                                            |
| ---------- | ------------------------------ | -------- | ------------------------------------------------------ |
| `type`     | `"group"`                      | Yes      | Must be `"group"`                                      |
| `title`    | `string`                       | Yes      | The display text for the dropdown                      |
| `children` | `array`                        | Yes      | The links inside the dropdown                          |
| `align`    | `"start" \| "center" \| "end"` | No       | Which region the group sits in (defaults to `"start"`) |
| `icon`     | `string`                       | No       | An icon to display next to the group. Accepts a built-in [icon key](../components/icons.mdx#built-in-icons) (Phosphor or Simple Icons) or a [custom URL](../components/icons.mdx#custom-icons). |

`children` accepts link items only. Each child takes the same properties as a [header link](#header-links).

To lay a dropdown out in titled columns, give its children a `section`. See [Mega Menus](mega-menus.md).

#### Version selector

Places the [version](versions.md) dropdown at a specific position in the header.

```json
{
  "type": "version-selector",
  "align": "end"
}
```

| Property | Type                           | Required | Description                                               |
| -------- | ------------------------------ | -------- | --------------------------------------------------------- |
| `type`   | `"version-selector"`           | Yes      | Must be `"version-selector"`                              |
| `align`  | `"start" \| "center" \| "end"` | No       | Which region the selector sits in (defaults to `"start"`) |

The selector only renders when your project defines more than one version. If you do not add this item, it renders next to your logo.

## Sidebar

The `navigation.sidebar` array defines links that appear in the footer of the sidebar navigation. These are useful for adding authentication links, support resources, or other important links that should be easily accessible from any page.

### Example

```json
// scalar.config.json
{
  "$schema": "https://registry.scalar.com/@scalar/schemas/config",
  "scalar": "2.0.0",
  "navigation": {
    "sidebar": [
      {
        "title": "Log in",
        "to": "https://dashboard.scalar.com/login",
        "icon": "phosphor/regular/sign-in"
      }
    ],
    "routes": {
      // ...
    }
  }
}
```

### Properties

| Property | Type                 | Required | Description                              |
| -------- | -------------------- | -------- | ---------------------------------------- |
| `title`  | `string`             | Yes      | The display text for the sidebar link    |
| `to`     | `string`             | Yes      | The route path or URL the link points to |
| `icon`   | `string`             | No       | An icon to display next to the link. Accepts a built-in [icon key](../components/icons.mdx#built-in-icons) (Phosphor or Simple Icons) or a [custom URL](../components/icons.mdx#custom-icons). |
| `newTab` | `boolean`            | No       | Whether to open the link in a new tab    |

## Tabs

The `navigation.tabs` array defines tabs that appear in the navigation area. Tabs provide a way to organize and highlight specific sections of your documentation, such as API references, that you want users to access quickly.

Tabs and a header work together, and you do not need both. If you use tabs without a header, your [logo](site-config.md#logo) renders in the tab bar.

### Example

```json
// scalar.config.json
{
  "$schema": "https://registry.scalar.com/@scalar/schemas/config",
  "scalar": "2.0.0",
  "navigation": {
    "tabs": [
      {
        "title": "API",
        "to": "/api",
        "icon": "phosphor/regular/plug"
      }
    ],
    "routes": {
      // ...
    }
  }
}
```

### Properties

| Property | Type     | Required | Description                            |
| -------- | -------- | -------- | -------------------------------------- |
| `title`  | `string` | Yes      | The display text for the tab           |
| `to`     | `string` | Yes      | The route path or URL the tab links to |
| `icon`   | `string` | No       | An icon to display next to the tab. Accepts a built-in [icon key](../components/icons.mdx#built-in-icons) (Phosphor or Simple Icons) or a [custom URL](../components/icons.mdx#custom-icons). |

### Multiple Tabs

You can define multiple tabs to provide quick access to different sections:

```json
"tabs": [
  {
    "title": "API",
    "to": "/tools/api",
    "icon": "phosphor/regular/plug"
  },
  {
    "title": "SDKs",
    "to": "/products/sdk-generator",
    "icon": "phosphor/regular/package"
  }
]
```

## Pages

Pages render markdown content from files in your repository. They are the most common route type and form the foundation of your documentation.

```json
"/getting-started": {
  "type": "page",
  "title": "Getting Started",
  "filepath": "docs/getting-started.md"
}
```

### Properties

| Property        | Type       | Required | Description                                                                                                                                                                                    |
| --------------- | ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`          | `"page"`   | Yes      | Must be `"page"`                                                                                                                                                                               |
| `groups`        | `string[]` | No       | Show the entry to visitors with a matching group. See [Personalization](personalization.md#filter-navigation).                                                                                 |
| `title`         | `string`   | No       | The display text in the navigation                                                                                                                                                             |
| `filepath`      | `string`   | Yes      | Relative path to the markdown file                                                                                                                                                             |
| `description`   | `string`   | No       | A description for SEO and metadata                                                                                                                                                             |
| `icon`          | `string`   | No       | An icon to display next to the page. Accepts a built-in [icon key](../components/icons.mdx#built-in-icons) (Phosphor or Simple Icons) or a [custom URL](../components/icons.mdx#custom-icons). |
| `showInSidebar` | `boolean`  | No       | Whether to show the page in the sidebar (defaults `true`)                                                                                                                                      |
| `hidden`        | `boolean`  | No       | Fully hide the page: no sidebar entry, no sitemap entry, and `noindex` (defaults `false`)                                                                                                      |
| `layout`        | `object`   | No       | Layout configuration options                                                                                                                                                                   |

### Hidden pages

There are two ways to keep a page out of your navigation, depending on whether the page should still be discoverable by search engines.

#### Truly hidden pages with `hidden`

Set `hidden` to `true` to fully hide a page. The page is:

- removed from the sidebar navigation,
- excluded from the generated `sitemap.xml`, and
- rendered with a `<meta name="robots" content="noindex">` tag so search engines do not index it.

The page stays reachable at its URL, which makes it a good fit for unlisted content like internal notes, early drafts, or pages you only want to share by direct link.

```json
"/internal-notes": {
  "type": "page",
  "title": "Internal Notes",
  "filepath": "docs/internal-notes.md",
  "hidden": true
}
```

If you need to override the automatic `noindex` for a hidden page, an explicit `robots` meta tag in the page's `head` configuration takes precedence.

Note that the site's `robots.txt` intentionally keeps allowing crawlers: they must be able to fetch the page to see the `noindex` tag, and URLs blocked by `robots.txt` can still show up in search results (title-only) when external sites link to them.

#### Sidebar-only hiding with `showInSidebar`

Set `showInSidebar` to `false` to hide a page from the sidebar navigation only. This is purely cosmetic: the page remains in the sitemap and stays indexable by search engines. This is useful for special pages like landing pages, promotional content, or forms that should not clutter the main navigation but should still be found through search.

```json
"/enterprise": {
  "type": "page",
  "title": "Enterprise",
  "filepath": "docs/enterprise.md",
  "showInSidebar": false
}
```

Users can still navigate to `/enterprise` directly, but the page will not appear in the sidebar. To make a page visible in the sidebar again, remove the `showInSidebar` property or set it to `true`.

In short: use `hidden: true` when the page should be invisible to search engines, and `showInSidebar: false` when it should only be invisible in the sidebar.

### Layout Options

Pages support layout configuration to customize how they are displayed. These options override the site-wide defaults in [`siteConfig.layout`](site-config.md#layout) for a single page. The [layout preset](layouts.md) is the one setting a page cannot override:

```json
"/introduction": {
  "type": "page",
  "title": "Introduction",
  "filepath": "docs/introduction.md",
  "layout": {
    "toc": false,
    "sidebar": false
  }
}
```

| Option        | Type      | Default | Description                              |
| ------------- | --------- | ------- | ---------------------------------------- |
| `toc`         | `boolean` | `true`  | Whether to show the table of contents    |
| `tocLayout`   | `"default" \| "condensed"` | — | How the table of contents is laid out. Falls back to the site-level [`layout.tocLayout`](site-config.md#table-of-contents-layout) option |
| `sidebar`     | `boolean` | `true`  | Whether to show the sidebar navigation   |
| `tabs`        | `boolean` | `true`  | Whether to show the navigation tabs      |
| `header`      | `boolean` | —       | Whether to show the header. Falls back to the site-level [`layout.header`](site-config.md#layout) option |
| `pageTitle`   | `boolean` | `true`  | Whether to show the page title           |
| `pageActions` | `boolean` | `true`  | Whether to show page actions             |
| `pageNav`     | `boolean` | `true`  | Whether to show previous and next page links at the bottom of the page |
| `lastUpdated` | `boolean` | `false` | Whether to show the date the page last changed, above the previous and next links. See [Last updated date](site-config.md#last-updated-date) |
| `feedback`    | `boolean` | —       | Whether to ask readers if the page was helpful. Falls back to the site-level [`layout.feedback`](site-config.md#layout) option. See [Page feedback](site-config.md#page-feedback) |
| `search`      | `object`  | —       | Search configuration for this page       |
| `colorSchemeToggle` | `"sidebar" \| "header" \| "tabs" \| false` | — | Where to show the light/dark toggle. Falls back to the site-level [`layout.colorSchemeToggle`](site-config.md#where-the-toggle-appears) option |

### Search Options

You can configure the search behavior on a per-page basis:

```json
"/api-reference": {
  "type": "page",
  "title": "API Reference",
  "filepath": "docs/api-reference.md",
  "layout": {
    "search": {
      "enabled": true,
      "position": "sidebar"
    }
  }
}
```

| Option     | Type                      | Default    | Description                             |
| ---------- | ------------------------- | ---------- | --------------------------------------- |
| `enabled`  | `boolean`                 | `true`     | Enable or disable search for this page  |
| `position` | `"header" \| "sidebar"`  | `"header"` | The position of the search bar          |

### Example with All Options

```json
"/pricing": {
  "type": "page",
  "title": "Pricing",
  "filepath": "documentation/guides/pricing.md",
  "description": "Explore our pricing plans",
  "icon": "phosphor/regular/coin-vertical",
  "layout": {
    "toc": false
  }
}
```

## API References

Scalar supports three ways to generate API references:

1. using a local file,
2. the [Registry](../../registry/index.md), or
3. remote URLs.

An API reference entry accepts `type: "openapi"` or `type: "asyncapi"`. Use whichever matches your document — the format is detected automatically.

### 1. Files

Reference an API document stored in your repository by specifying a relative path from your configuration root:

```json
{
  "/api": {
    "type": "openapi",
    "title": "My API",
    "filepath": "docs/api-reference/openapi.yaml",
    "icon": "phosphor/regular/plug"
  }
}
```

### 2. Registry

Upload your API document to the [Registry](../../registry/index.md), then reference it by namespace and slug:

```bash
scalar auth login
scalar registry publish ./openapi.yaml \
  --namespace my-organization \
  --slug your-api
```

```json
"/api": {
  "type": "openapi",
  "title": "My API",
  "namespace": "my-organization",
  "slug": "your-api",
  // "version": "1.0.0"
}
```

When someone updates that API document in the Registry, Scalar republishes any connected Docs project that references it. This keeps your API documentation up to date automatically.

### 3. URL

Point an API reference at a document hosted somewhere else:

```json
"/api": {
  "type": "openapi",
  "title": "My API",
  "url": "https://example.com/openapi.json"
}
```

Scalar fetches the URL while your documentation is being built and writes the document into the deployed site. It is not fetched again when a reader opens the page, so a change to the remote document shows up on your next deployment — push a commit, or start a new deployment from the [Scalar Dashboard](https://dashboard.scalar.com/).

If you want the reference to follow your API without a deployment, publish the document to the [Registry](../../registry/index.md) and reference it by namespace and slug instead. Updating it there republishes every Docs project that points at it.

Some things worth knowing before you use a URL:

- **The URL has to be publicly reachable.** The build sends a plain `GET` with no authentication headers, from Scalar's build infrastructure rather than from your reader's browser, so a document behind a login, a VPN, or an IP allowlist will not load. Anything you put in the URL — a query-string token included — is stored in your `scalar.config.json`, so treat it as readable by anyone who can read the repository.
- **The document should be self-contained.** `$ref`s pointing at absolute `https://` URLs are followed and bundled in, but relative ones such as `./schemas/pet.yaml` are not — there is no local directory to resolve them against. They are left as written, and the parts of the reference that depend on them render empty.

### AsyncAPI

To document an event-driven API, use `type: "asyncapi"` and point it at your AsyncAPI document. This works with files, the Registry, or a remote URL, exactly like an `openapi` entry:

```json
"/events": {
  "type": "asyncapi",
  "title": "My Events API",
  "filepath": "docs/api-reference/asyncapi.yaml"
}
```

The entry renders your channels, operations, and messages in the sidebar. See [AsyncAPI](../../../asyncapi.md) for what gets rendered and how the document maps onto the reference.

### Properties

| Property     | Type                             | Required | Description                                                                                                                                                                                         |
| ------------ | -------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`       | `"openapi" \| "asyncapi"`        | Yes      | Marks the entry as an API reference                                                                                                                                                                 |
| `groups`     | `string[]`                       | No       | Show the entry to visitors with a matching group. See [Personalization](personalization.md#filter-navigation).                                                                                      |
| `title`      | `string`                         | No       | The display text in the navigation                                                                                                                                                                  |
| `filepath`   | `string`                         | No       | Relative path to the API document                                                                                                                                                                   |
| `url`        | `string`                         | No       | URL the API document is fetched from at build time                                                                                                                                                  |
| `namespace`  | `string`                         | No       | Registry namespace (when using Registry)                                                                                                                                                            |
| `slug`       | `string`                         | No       | Registry slug (when using Registry)                                                                                                                                                                 |
| `version`    | `string`                         | No       | Registry version (when using Registry)                                                                                                                                                              |
| `icon`       | `string`                         | No       | An icon to display next to the reference. Accepts a built-in [icon key](../components/icons.mdx#built-in-icons) (Phosphor or Simple Icons) or a [custom URL](../components/icons.mdx#custom-icons). |
| `mode`       | `"flat" \| "nested" \| "folder"` | No       | How the API reference is displayed in the sidebar                                                                                                                                                   |
| `singlePage` | `boolean`                        | No       | Render all operations on a single page (defaults to `false`)                                                                                                                                        |
| `select`     | `string \| object`               | No       | Render one part of the API in place of the whole reference. See [Selecting Part of an API](#selecting-part-of-an-api)                                                                               |
| `hidden`     | `boolean`                        | No       | Fully hide the API reference and all its generated pages (defaults to `false`)                                                                                                                      |
| `config`     | `object`                         | No       | API Reference configuration options                                                                                                                                                                 |

### Display Modes

- `folder` (default): Shows a single level of links with a folder icon
- `flat`: Shows a single level of links with a section title
- `nested`: Shows a sub-sidebar with breadcrumbs for deep navigation

### Single Page Mode

By default, Docs creates a separate page for each API operation. Set `singlePage` to `true` to render all operations on a single page instead:

```json
"/api": {
  "type": "openapi",
  "title": "My API",
  "filepath": "docs/api-reference/openapi.yaml",
  "singlePage": true
}
```

This is useful when you want a scrollable, single-page API reference similar to traditional API documentation layouts.

### Selecting Part of an API

By default, an API reference entry renders the whole API: an Introduction, the tags with their operations, and Models. Set `select` to render just one part of it in the entry's place. Only that part shows up in the sidebar, and only its pages are built.

If you keep one API document per operation, `"operations"` puts the operation straight into the sidebar, with no Introduction, tag or Models around it:

```json
"/orders": {
  "type": "group",
  "title": "Orders",
  "children": {
    "/create": {
      "type": "openapi",
      "title": "Create an order",
      "filepath": "docs/api/create-order.yaml",
      "select": "operations"
    },
    "/get": {
      "type": "openapi",
      "title": "Get an order",
      "filepath": "docs/api/get-order.yaml",
      "select": "operations"
    }
  }
}
```

Each entry shows up as a single row. `/orders/create` opens the create operation and `/orders/get` opens the get operation. If a document holds more than one operation, `"operations"` lists each of them as its own row.

`select` takes one of these values:

| Value                                 | Renders                                                              |
| ------------------------------------- | -------------------------------------------------------------------- |
| `"operations"`                        | Every operation as its own row, with no Introduction, tags or Models |
| `"introduction"`                      | The Introduction                                                     |
| `"models"`                            | The Models section                                                   |
| `{ "operation": "GET /orders/{id}" }` | One operation, by method and path                                    |
| `{ "operationId": "getOrder" }`       | One operation, by its `operationId`                                  |
| `{ "tag": "Orders" }`                 | One tag with its operations                                          |
| `{ "webhook": "POST order.created" }` | One webhook, by method and name                                      |

A few rules for the object forms:

- **`operation`** takes the path exactly as it's written under `paths` in your API document, path parameters and all: `GET /orders/{id}`, not `GET /orders/123`. The method can be upper or lower case, unless the document has two methods that differ only by case (OpenAPI 3.2 allows custom methods such as `COPY` and `copy`). Then write it exactly as the document does.
- **`operationId`** keeps working when the path changes, but it only finds operations that have an `operationId` in the API document.
- **`tag`** takes the tag's `name`, not its `x-displayName`.
- **`webhook`** takes the webhook's name as it's written under `webhooks`.
- When an operation or webhook is listed under more than one tag, add `tag` to say which one to use: `{ "operation": "GET /orders/{id}", "tag": "Orders" }`. You only need it in that case, and the build tells you when you do.

If a selector doesn't match anything in the API document, the build fails. When it names an operation, tag or webhook that isn't there, the error lists the ones the document does have, so you can fix the typo. `"models"` also fails when `config.hideModels` is set.

`select` is built around OpenAPI. On an AsyncAPI document, `"operations"`, `operation`, `operationId` and `webhook` find nothing and fail the build, because AsyncAPI has channels instead of operations and webhooks.

Some things worth knowing before you use `select`:

- **The entry's own path opens the selection's first page.** That page's generated URL redirects to the entry's path. Any other pages in the selection keep their generated URLs.
- **`title` labels the row** when the selection is a single row. `icon` and `mode` don't apply: API reference rows don't show an icon, and there is no folder to display.
- **You can't combine it with `singlePage`.**
- **Adding `select` to an existing entry removes the pages it leaves out.** Unless you select `"introduction"`, the entry's path opens the selection instead of the Introduction, and the Models, tag and operation pages outside the selection return a 404. Add [redirects](redirects.md) for any links pointing at them.
- **Each entry builds its own copy of the API document.** Several entries pointing at the same file build and ship that document once per entry, so keep it to a handful per file. To show a whole large API, use one entry without `select`.

### Hiding an API Reference

Set `hidden` to `true` to fully hide an API reference. The setting cascades to every page generated from the API document — all operation, tag, model, and webhook pages are removed from the sidebar, excluded from `sitemap.xml`, and rendered with a `noindex` meta tag. The pages stay reachable at their URLs, so you can still share them by direct link. See [Hidden pages](#hidden-pages) for details on how `hidden` compares to `showInSidebar`.

```json
"/internal-api": {
  "type": "openapi",
  "title": "Internal API",
  "filepath": "docs/internal-api/openapi.yaml",
  "hidden": true
}
```

### API Reference configuration

When you add an API reference route (`type: "openapi"` or `type: "asyncapi"`) in your navigation, you can pass API Reference options by adding a `config` object. Only the options listed below can be set here. Other [API Reference options](../../../configuration.md), like `theme` or `layout`, are ignored here. Set the site's theme with [`siteConfig.theme`](themes.md) instead.

Example:

```json
// scalar.config.json
"/api": {
  "type": "openapi",
  "title": "My API",
  "url": "https://example.com/openapi.json",
  "mode": "nested",
  "config": {
    "authentication": {
      "preferredSecurityScheme": "httpBasic",
      "securitySchemes": {
        "httpBasic": {
          "type": "http",
          "scheme": "basic",
          "username": "my-username"
        }
      }
    }
  }
}
```

- [`authentication`](../../../configuration.md#authentication)
- [`baseServerURL`](../../../configuration.md#baseserverurl)
- [`defaultHttpClient`](../../../configuration.md#defaulthttpclient)
- [`defaultOpenAllTags`](../../../configuration.md#defaultopenalltags)
- [`documentDownloadType`](../../../configuration.md#documentdownloadtype)
- [`expandAllModelSections`](../../../configuration.md#expandallmodelsections)
- [`expandAllResponses`](../../../configuration.md#expandallresponses)
- [`hiddenClients`](../../../configuration.md#hiddenclients)
- [`hideClientButton`](../../../configuration.md#hideclientbutton)
- [`hideModels`](../../../configuration.md#hidemodels)
- [`hideTestRequestButton`](../../../configuration.md#hidetestrequestbutton)
- [`operationTitleSource`](../../../configuration.md#operationtitlesource)
- [`orderRequiredPropertiesFirst`](../../../configuration.md#orderrequiredpropertiesfirst)
- [`orderSchemaPropertiesBy`](../../../configuration.md#orderschemapropertiesby)
- [`proxyUrl`](../../../configuration.md#proxyurl)
- [`servers`](../../../configuration.md#servers)
- [`showOperationId`](../../../configuration.md#showoperationid)

Each option works the same way as in the API Reference, except that `proxyUrl` defaults to `https://proxy.scalar.com`.

## Groups

Groups allow you to organize related pages, API references, and links into collapsible sections in your navigation. They can be nested to create multi-level hierarchies.

```json
"/products": {
  "type": "group",
  "title": "Products",
  "mode": "flat",
  "icon": "phosphor/regular/package",
  "children": {
    "/docs": {
      "type": "page",
      "title": "Documentation",
      "filepath": "docs/documentation.md"
    },
    "/api": {
      "type": "openapi",
      "title": "API Reference",
      "filepath": "openapi.yaml"
    }
  }
}
```

### Properties

| Property   | Type                             | Required | Description                                                                                                                                                                                     |
| ---------- | -------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`     | `"group"`                        | Yes      | Must be `"group"`                                                                                                                                                                               |
| `groups`   | `string[]`                       | No       | Show a group and its children to visitors with a matching group. On a top-level section, this also hides its sidebar and navigation links into the section. See [Personalization](personalization.md#filter-navigation).                   |
| `title`    | `string`                         | No       | The display text in the navigation                                                                                                                                                              |
| `children` | `object`                         | Yes      | An object containing nested routes                                                                                                                                                              |
| `mode`     | `"flat" \| "nested" \| "folder"` | No       | How the group is displayed                                                                                                                                                                      |
| `icon`     | `string`                         | No       | An icon to display next to the group. Accepts a built-in [icon key](../components/icons.mdx#built-in-icons) (Phosphor or Simple Icons) or a [custom URL](../components/icons.mdx#custom-icons). |
| `page`     | `object`                         | No       | A page to navigate to when clicking the folder (folder mode only)                                                                                                                               |
| `open`     | `boolean`                        | No       | Whether the folder is expanded by default (folder mode only)                                                                                                                                    |
| `hidden`   | `boolean`                        | No       | Fully hide the group and everything nested under it (defaults to `false`)                                                                                                                       |

### Display Modes

Groups support three display modes:

- **`flat`**: Shows a section title with child links directly beneath it. Ideal for top-level categories.
- **`nested`**: Shows a sub-sidebar with breadcrumbs for deep navigation. Good for complex documentation structures.
- **`folder`**: (default): Shows a single level of links with a folder icon. Suitable for simple groupings.

### Hiding Groups

Set `hidden` to `true` on a group to fully hide it along with everything nested under it — child pages, nested groups, and any API references. All affected pages are removed from the sidebar, excluded from `sitemap.xml`, and rendered with a `noindex` meta tag, while remaining reachable at their URLs. See [Hidden pages](#hidden-pages) for details on how `hidden` compares to `showInSidebar`.

This works at both levels: on a top-level route section directly under `navigation.routes` and on a group nested inside another group, with the same cascade to every page underneath. Since a top-level route section has no sidebar row of its own, `hidden` there only affects indexing — and any [tabs](#tabs) or [header links](#header) pointing at that section are configured separately and are not removed automatically.

```json
"/internal": {
  "type": "group",
  "title": "Internal",
  "hidden": true,
  "children": {
    "/runbooks": {
      "type": "page",
      "title": "Runbooks",
      "filepath": "docs/internal/runbooks.md"
    }
  }
}
```

### Nesting Groups

Groups can contain other groups to create deep navigation hierarchies:

```json
"/products": {
  "type": "group",
  "title": "Products",
  "mode": "flat",
  "children": {
    "/docs": {
      "type": "group",
      "title": "Docs",
      "mode": "nested",
      "icon": "phosphor/regular/book",
      "children": {
        "getting-started": {
          "type": "page",
          "title": "Getting Started",
          "filepath": "docs/getting-started.md"
        },
        "configuration": {
          "type": "group",
          "title": "Configuration",
          "mode": "flat",
          "children": {
            "navigation": {
              "type": "page",
              "title": "Navigation",
              "filepath": "docs/configuration/navigation.md"
            }
          }
        }
      }
    }
  }
}
```

### Folder Landing Pages

Folders can have an associated landing page using the `page` property. When a user clicks on the folder title in the sidebar, they navigate to this page instead of just expanding the folder. This is useful for sections that need both an overview page and child pages.

```json
"/company": {
  "type": "group",
  "title": "Company",
  "mode": "folder",
  "icon": "phosphor/regular/building",
  "page": {
    "type": "page",
    "title": "About Us",
    "filepath": "docs/company/index.md"
  },
  "children": {
    "/team": {
      "type": "page",
      "title": "Our Team",
      "filepath": "docs/company/team.md"
    },
    "/careers": {
      "type": "page",
      "title": "Careers",
      "filepath": "docs/company/careers.md"
    }
  }
}
```

In this example, clicking "Company" in the sidebar navigates to the "About Us" page (`docs/company/index.md`), while the folder can still be expanded to show "Our Team" and "Careers" as child pages.

The `page` property accepts the same configuration as a regular page route:

| Property      | Type      | Required | Description                        |
| ------------- | --------- | -------- | ---------------------------------- |
| `type`        | `"page"`  | Yes      | Must be `"page"`                   |
| `title`       | `string`  | No       | The display text for the page      |
| `filepath`    | `string`  | Yes      | Relative path to the markdown file |
| `description` | `string`  | No       | A description for SEO and metadata |

### Default Folder State

By default, folders start in a collapsed state. Use the `open` property to have a folder expanded when the page loads:

```json
"/guides": {
  "type": "group",
  "title": "Guides",
  "mode": "folder",
  "open": true,
  "children": {
    "/quickstart": {
      "type": "page",
      "title": "Quickstart",
      "filepath": "docs/guides/quickstart.md"
    },
    "/advanced": {
      "type": "page",
      "title": "Advanced Usage",
      "filepath": "docs/guides/advanced.md"
    }
  }
}
```

## Links

Links allow you to add external URLs to your navigation. Unlike pages that render content from files, links redirect users to external resources.

```json
"/github": {
  "type": "link",
  "title": "GitHub",
  "url": "https://github.com/scalar/scalar",
  "icon": "phosphor/regular/github-logo"
}
```

### Properties

| Property | Type       | Required | Description                                                                                                                                                                                    |
| -------- | ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`   | `"link"`   | Yes      | Must be `"link"`                                                                                                                                                                               |
| `groups` | `string[]` | No       | Show the entry to visitors with a matching group. See [Personalization](personalization.md#filter-navigation).                                                                                 |
| `title`  | `string`   | No       | The display text in the navigation                                                                                                                                                             |
| `url`    | `string`   | Yes      | The external URL to link to                                                                                                                                                                    |
| `icon`   | `string`   | No       | An icon to display next to the link. Accepts a built-in [icon key](../components/icons.mdx#built-in-icons) (Phosphor or Simple Icons) or a [custom URL](../components/icons.mdx#custom-icons). |
| `hidden` | `boolean`  | No       | Hide the link from the sidebar (defaults to `false`)                                                                                                                                           |

Since a link points to an external URL, there is no page to exclude from the sitemap or deindex — on links, `hidden: true` only removes the sidebar entry. The option exists on all route types for consistency.

### Example

Here is an example of a group containing multiple links:

```json
"/contact": {
  "type": "group",
  "title": "Let's Chat",
  "mode": "flat",
  "children": {
    "/github": {
      "title": "GitHub",
      "icon": "phosphor/regular/github-logo",
      "url": "https://github.com/scalar/scalar",
      "type": "link"
    },
    "/email": {
      "title": "Support",
      "icon": "phosphor/regular/envelope",
      "url": "mailto:support@scalar.com",
      "type": "link"
    },
    "/demo": {
      "title": "Book a Demo",
      "icon": "phosphor/regular/monitor",
      "url": "https://scalar.cal.com/forms/142d1e65-97d2-4d03-94c3-96f98ddef95a",
      "type": "link"
    }
  }
}
```

Links can also be used for `mailto:` URLs to create email links, or any other valid URL scheme.
