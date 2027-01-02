from html import escape
import json
import re
from enum import Enum
from django.http import HttpResponse
from ninja.openapi.docs import DocsBase
from pydantic import BaseModel, ConfigDict, Field
from typing import List, Dict, Any, Union, Optional, Literal


# Match the BCP 47 structure and the irregular grandfathered tags from RFC 5646.
_LANGUAGE_TAG = re.compile(
    r"(?:(?:[a-z]{2,3}(?:-[a-z]{3}){0,3}|[a-z]{4,8})"
    r"(?:-[a-z]{4})?(?:-(?:[a-z]{2}|[0-9]{3}))?"
    r"((?:-(?:[a-z0-9]{5,8}|[0-9][a-z0-9]{3}))*)"
    r"((?:-[0-9a-wy-z](?:-[a-z0-9]{2,8})+)*)(?:-x(?:-[a-z0-9]{1,8})+)?|"
    r"en-gb-oed|i-(?:ami|bnn|default|enochian|hak|klingon|lux|mingo|navajo|pwn|tao|tay|tsu)|sgn-(?:be-fr|be-nl|ch-de))",
    re.IGNORECASE | re.ASCII,
)


def _document_language(locale: object) -> str:
    """Resolve the locale for the HTML document before Scalar mounts."""
    if not isinstance(locale, str):
        return "en"

    normalized = locale.strip().replace("_", "-")
    # A malformed tag or a POSIX locale can still identify its base language.
    base = re.split(r"[-.@]", normalized, maxsplit=1)[0]
    for candidate in (normalized, base):
        match = _LANGUAGE_TAG.fullmatch(candidate)
        if match is None:
            continue

        variants = (match[1] or "").lower().split("-")
        extensions = re.findall(r"-([0-9a-wy-z])-", (match[2] or "").lower())
        if len(variants) == len(set(variants)) and len(extensions) == len(set(extensions)):
            return candidate

    return "en"


def _inline_script_json(value: object) -> str:
    """Serialize JSON without allowing HTML tokens to change the script context."""
    return json.dumps(value).replace("<", r"\u003c")


class Layout(Enum):
    MODERN = "modern"
    CLASSIC = "classic"


class SearchHotKey(Enum):
    A = "a"
    B = "b"
    C = "c"
    D = "d"
    E = "e"
    F = "f"
    G = "g"
    H = "h"
    I = "i"
    J = "j"
    K = "k"
    L = "l"
    M = "m"
    N = "n"
    O = "o"
    P = "p"
    Q = "q"
    R = "r"
    S = "s"
    T = "t"
    U = "u"
    V = "v"
    W = "w"
    X = "x"
    Y = "y"
    Z = "z"


class Theme(Enum):
    ALTERNATE = "alternate"
    DEFAULT = "default"
    MOON = "moon"
    PURPLE = "purple"
    SOLARIZED = "solarized"
    BLUE_PLANET = "bluePlanet"
    SATURN = "saturn"
    KEPLER = "kepler"
    MARS = "mars"
    DEEP_SPACE = "deepSpace"
    LASERWAVE = "laserwave"
    NONE = "none"


class DocumentDownloadType(Enum):
    JSON = "json"
    YAML = "yaml"
    BOTH = "both"
    NONE = "none"


class AgentConfig(BaseModel):
    """Agent Scalar configuration. Use key for production, disabled to turn off."""

    key: Optional[str] = Field(
        default=None,
        description="Agent Scalar key for production. Required for production deployments.",
    )

    disabled: Optional[bool] = Field(
        default=None,
        description="When True, disables Agent Scalar for this source or globally.",
    )

    model_config = ConfigDict(extra="forbid")


class OpenAPISource(BaseModel):
    """Configuration for a single OpenAPI source"""

    title: Optional[str] = Field(
        default=None,
        description="Display name for the API. If not provided, will fallback to 'API #1', 'API #2', etc.",
    )

    slug: Optional[str] = Field(
        default=None,
        description="URL identifier for the API. If not provided, will be auto-generated from the title or index.",
    )

    url: Optional[str] = Field(
        default=None,
        description="URL to the OpenAPI document (JSON or YAML). Mutually exclusive with content.",
    )

    content: Optional[Union[str, Dict[str, Any]]] = Field(
        default=None,
        description="Direct OpenAPI content as string (JSON/YAML) or dictionary. Mutually exclusive with url.",
    )

    default: bool = Field(
        default=False,
        description="Whether this source should be the default when multiple sources are provided.",
    )

    agent: Optional[AgentConfig] = Field(
        default=None,
        description="Agent Scalar configuration for this source (key for production, disabled to turn off).",
    )

    model_config = ConfigDict(extra="forbid")  # Don't allow extra fields


class LocalizationConfig(BaseModel):
    """Configures localized UI labels and the language of the HTML page."""

    locale: Optional[str] = None
    direction: Optional[Literal["ltr", "rtl", "auto"]] = None
    translations: Optional[Dict[str, Any]] = None


class ScalarConfig(BaseModel):
    """Configuration for Scalar API Reference"""

    openapi_url: Optional[str] = Field(
        default=None,
        description="The OpenAPI URL that Scalar should load and use. This is normally done automatically by FastAPI using the default URL `/api/openapi.json`. If content or sources are provided, this parameter is ignored.",
    )

    title: Optional[str] = Field(
        default=None,
        description="The HTML <title> content, normally shown in the browser tab. Defaults to 'Scalar' if not provided.",
    )

    content: Optional[Union[str, Dict[str, Any]]] = Field(
        default=None,
        description="Directly pass an OpenAPI/Swagger document as a string (JSON or YAML) or as a dictionary. If sources are provided, this parameter is ignored.",
    )

    sources: Optional[List[OpenAPISource]] = Field(
        default=None,
        description="Add multiple OpenAPI documents to render all of them. Each source can have a title, slug, url, content, and default flag.",
    )

    scalar_js_url: str = Field(
        default="https://cdn.jsdelivr.net/npm/@scalar/api-reference",
        description="The URL to use to load the Scalar JavaScript. It is normally set to a CDN URL.",
    )

    scalar_proxy_url: str = Field(
        default="",
        description="The URL to use to set the Scalar Proxy. It is normally set to a Scalar API URL (https://proxy.scalar.com).",
    )

    trusted_local_origins: list[str] | None = Field(
        default=None,
        description="HTTP(S) origins treated as local for API proxy routing and OAuth authorization.",
    )

    scalar_favicon_url: str = Field(
        default="https://django-ninja.dev/img/favicon.png",
        description="The URL of the favicon to use. It is normally shown in the browser tab.",
    )

    layout: Layout = Field(
        default=Layout.MODERN,
        description="The layout to use for Scalar. Default is 'modern'.",
    )

    show_sidebar: bool = Field(
        default=True,
        description="A boolean to show the sidebar. Default is True which means the sidebar is shown.",
    )

    show_badges_in_sidebar: bool = Field(
        default=False,
        description="Whether to show x-badges in the sidebar. Default is False.",
    )

    hide_download_button: bool = Field(
        default=False,
        description="A boolean to hide the download button. @deprecated Use document_download_type instead.",
    )

    document_download_type: DocumentDownloadType = Field(
        default=DocumentDownloadType.BOTH,
        description="Sets the file type of the document to download, set to 'none' to hide the download button. Default is 'both'.",
    )

    hide_test_request_button: bool = Field(
        default=False,
        description="Whether to show the 'Test Request' button. Default is False which means the test request button is shown.",
    )

    hide_open_in_ai_links: bool = Field(
        default=False,
        description="Hide third-party AI links in the Open in menu for operations.",
    )

    interpolate_request_variables: bool = Field(
        default=True,
        description="Treat double-brace variables as literal text when False.",
    )

    hide_models: bool = Field(
        default=False,
        description="Hide schema models and reusable AsyncAPI messages. Defaults to False.",
    )

    hide_search: bool = Field(
        default=False,
        description="Whether to show the sidebar search bar. Default is False which means the search bar is shown.",
    )

    dark_mode: Optional[bool] = Field(
        default=None,
        description="Whether dark mode is on or off initially (light mode). Default is None which means the dark mode is not set.",
    )

    force_dark_mode_state: Optional[str] = Field(
        default=None,
        description="Force dark mode state to always be this state no matter what. Can be 'dark' or 'light'. Default is None.",
    )

    hide_dark_mode_toggle: bool = Field(
        default=False,
        description="Whether to show the dark mode toggle. Default is False which means the dark mode toggle is shown.",
    )

    search_hot_key: SearchHotKey = Field(
        default=SearchHotKey.K,
        description="The hotkey to use for search. Default is 'k' (e.g. CMD+k).",
    )

    http_clients: Optional[List[str]] = Field(
        default=None,
        description='Built-in HTTP client IDs such as "node/undici" or target wildcards such as "shell/*". An empty list hides all built-in clients.',
    )

    default_http_client: Optional[str] = Field(
        default=None,
        description='The default code sample client ID, such as "node/fetch".',
    )

    hidden_clients: Union[bool, Dict[str, Union[bool, List[str]]], List[str]] = Field(
        default_factory=list,
        description="A dictionary with the keys being the target names and the values being a boolean to hide all clients of the target or a list clients. Default is [] which means no clients are hidden.",
    )

    base_server_url: str = Field(
        default="",
        description="If you want to prefix all relative servers with a base URL, you can do so here. Default is empty string.",
    )

    servers: List[Dict[str, Any]] = Field(
        default_factory=list,
        description="List of OpenAPI Server Objects. Each item must have a required 'url' (string) and may have optional 'description' (string) and 'variables' (map). Example: [{\"url\": \"https://api.example.com\", \"description\": \"Production\"}]. Default is [] which means no servers are provided.",
    )

    plugin_urls: List[str] = Field(
        default_factory=list,
        description="URLs of ESM modules that provide additional API Reference plugins. Each module is imported in the browser before the API Reference mounts, and its default export is registered as a plugin. Default is [] which means no plugin URLs are provided.",
    )

    default_open_all_tags: bool = Field(
        default=False,
        description="A boolean to open all tags by default. Default is False which means all tags are closed by default.",
    )

    expand_all_model_sections: bool = Field(
        default=False,
        description="Whether to expand all model sections by default. Default is False which means model sections are closed by default.",
    )

    expand_all_responses: bool = Field(
        default=False,
        description="Whether to expand all response sections by default. Default is False which means response sections are closed by default.",
    )

    order_required_properties_first: bool = Field(
        default=True,
        description="Whether to order required properties first in schema objects. Default is True which means required properties are shown first.",
    )

    authentication: Dict[str, Any] = Field(
        default_factory=dict,
        description="A dictionary of additional authentication information. Default is {} which means no authentication information is provided.",
    )

    show_default_clients_with_sdk_installation: bool = Field(
        default=False,
        description="Show built-in HTTP clients alongside SDK installation tabs in the introduction. Default is False, which shows only SDK tabs when installation instructions are available.",
    )

    multipart_naming: Optional[Literal["indexed-dot"]] = Field(
        default=None,
        description="Use indexed dotted names for nested multipart form fields.",
    )

    hide_client_button: bool = Field(
        default=False,
        description="Whether to show the client button from the reference sidebar and modal. Default is False which means the client button is shown.",
    )

    persist_selected_client: bool = Field(
        default=True,
        description="Whether to save and restore the selected code sample client in local storage. Set to False to keep client selection on the current page only.",
    )

    persist_auth: bool = Field(
        default=False,
        description="Whether to persist authentication credentials in local storage. Default is False which means authentication is not persisted.",
    )

    with_default_fonts: bool = Field(
        default=True,
        description="Deprecated: Scalar uses the system font stack and no longer loads web fonts, so this option has no effect.",
    )

    custom_css: str = Field(
        default="",
        description="Custom CSS string to apply to the API reference. Default is empty string.",
    )

    integration: Optional[str] = Field(
        default=None,
        description="The integration type. Default is None. Set to a different value to override.",
    )

    theme: Theme = Field(
        default=Theme.DEFAULT,
        description="The theme to use for Scalar. Default is 'default'.",
    )

    show_developer_tools: Literal["always", "localhost", "never"] = Field(
        default="localhost",
        description="Control the visibility of the top developer tools panel. Options are 'always', 'localhost', or 'never'. Default is 'localhost'.",
    )

    telemetry: bool = Field(
        default=True,
        description="Whether to enable telemetry. Only tracks whether a request was sent through the API client. Default is True which means telemetry is enabled.",
    )

    agent: Optional[AgentConfig] = Field(
        default=None,
        description="Agent Scalar configuration (e.g. disabled=True to disable globally).",
    )

    localization: Optional[LocalizationConfig] = Field(
        default=None,
        description="Locale, text direction, and translation overrides for the API reference.",
    )

    model_config = ConfigDict(
        extra="forbid",
        use_enum_values=False,  # Keep enum objects instead of converting to values
    )


scalar_theme = """
/* Use the bundled palette until the developer tools select a registered theme. */
:where(:root:not(:has([data-scalar-registered-theme]))) .light-mode {
  --scalar-color-1: #1b1b1b;
  --scalar-color-2: #757575;
  --scalar-color-3: #8e8e8e;
  --scalar-color-accent: #009485;

  --scalar-background-1: #fff;
  --scalar-background-2: #fcfcfc;
  --scalar-background-3: #f8f8f8;
  --scalar-background-accent: #ecf8f6;

  --scalar-border-color: rgba(0, 0, 0, 0.1);
}
:where(:root:not(:has([data-scalar-registered-theme]))) .dark-mode {
  --scalar-color-1: rgba(255, 255, 255, 0.9);
  --scalar-color-2: rgba(255, 255, 255, 0.62);
  --scalar-color-3: rgba(255, 255, 255, 0.44);
  --scalar-color-accent: #00ccb8;

  --scalar-background-1: #1f2129;
  --scalar-background-2: #282a35;
  --scalar-background-3: #30323d;
  --scalar-background-accent: #223136;

  --scalar-border-color: rgba(255, 255, 255, 0.1);
}
/* Document Sidebar */
:where(:root:not(:has([data-scalar-registered-theme]))) .light-mode .t-doc__sidebar {
  --scalar-sidebar-background-1: var(--scalar-background-1);
  --scalar-sidebar-item-hover-color: currentColor;
  --scalar-sidebar-item-hover-background: var(--scalar-background-2);
  --scalar-sidebar-item-active-background: var(--scalar-background-accent);
  --scalar-sidebar-border-color: var(--scalar-border-color);
  --scalar-sidebar-color-1: var(--scalar-color-1);
  --scalar-sidebar-color-2: var(--scalar-color-2);
  --scalar-sidebar-color-active: var(--scalar-color-accent);
  --scalar-sidebar-search-background: transparent;
  --scalar-sidebar-search-border-color: var(--scalar-border-color);
  --scalar-sidebar-search--color: var(--scalar-color-3);
}

:where(:root:not(:has([data-scalar-registered-theme]))) .dark-mode .sidebar {
  --scalar-sidebar-background-1: var(--scalar-background-1);
  --scalar-sidebar-item-hover-color: currentColor;
  --scalar-sidebar-item-hover-background: var(--scalar-background-2);
  --scalar-sidebar-item-active-background: var(--scalar-background-accent);
  --scalar-sidebar-border-color: var(--scalar-border-color);
  --scalar-sidebar-color-1: var(--scalar-color-1);
  --scalar-sidebar-color-2: var(--scalar-color-2);
  --scalar-sidebar-color-active: var(--scalar-color-accent);
  --scalar-sidebar-search-background: transparent;
  --scalar-sidebar-search-border-color: var(--scalar-border-color);
  --scalar-sidebar-search--color: var(--scalar-color-3);
}

/* advanced */
:where(:root:not(:has([data-scalar-registered-theme]))) .light-mode {
  --scalar-button-1: rgb(49 53 56);
  --scalar-button-1-color: #fff;
  --scalar-button-1-hover: rgb(28 31 33);

  --scalar-color-green: #009485;
  --scalar-color-red: #d52b2a;
  --scalar-color-yellow: #ffaa01;
  --scalar-color-blue: #0a52af;
  --scalar-color-orange: #953800;
  --scalar-color-purple: #8251df;

  --scalar-scrollbar-color: rgba(0, 0, 0, 0.18);
  --scalar-scrollbar-color-active: rgba(0, 0, 0, 0.36);
}
:where(:root:not(:has([data-scalar-registered-theme]))) .dark-mode {
  --scalar-button-1: #f6f6f6;
  --scalar-button-1-color: #000;
  --scalar-button-1-hover: #e7e7e7;

  --scalar-color-green: #00ccb8;
  --scalar-color-red: #e5695b;
  --scalar-color-yellow: #ffaa01;
  --scalar-color-blue: #78bffd;
  --scalar-color-orange: #ffa656;
  --scalar-color-purple: #d2a8ff;

  --scalar-scrollbar-color: rgba(255, 255, 255, 0.24);
  --scalar-scrollbar-color-active: rgba(255, 255, 255, 0.48);
}
:root {
  --scalar-radius: 3px;
  --scalar-radius-lg: 6px;
  --scalar-radius-xl: 8px;
}
.scalar-card:nth-of-type(3) {
  display: none;
}"""


def get_scalar_api_reference(config: ScalarConfig) -> HttpResponse:
    # Build configuration object with only non-default values
    js_config = {}

    # Handle sources vs content vs URL - sources takes highest precedence
    if config.sources is not None:
        # Convert Pydantic models to dictionaries, filtering out None values
        sources_dict = []
        for source in config.sources:
            source_dict = source.model_dump(exclude_none=True)
            sources_dict.append(source_dict)
        js_config["sources"] = sources_dict
    elif config.content is not None:
        js_config["content"] = config.content
    elif config.openapi_url is not None:
        js_config["url"] = config.openapi_url
    else:
        # Default to the standard Django Ninja OpenAPI URL
        js_config["url"] = "/api/openapi.json"

    # Only add options that differ from defaults
    if config.scalar_proxy_url:
        js_config["proxyUrl"] = config.scalar_proxy_url
    if config.trusted_local_origins is not None:
        js_config["trustedLocalOrigins"] = config.trusted_local_origins

    if config.layout != Layout.MODERN:
        js_config["layout"] = config.layout.value

    if not config.show_sidebar:  # Default is True
        js_config["showSidebar"] = config.show_sidebar

    if config.show_badges_in_sidebar:  # Default is False
        js_config["showBadgesInSidebar"] = config.show_badges_in_sidebar

    # Handle download button configuration
    if (
        config.hide_download_button
    ):  # Deprecated, but still supported for backwards compatibility
        js_config["hideDownloadButton"] = config.hide_download_button
    elif config.document_download_type != DocumentDownloadType.BOTH:  # Default is BOTH
        js_config["documentDownloadType"] = config.document_download_type.value

    if config.hide_test_request_button:  # Default is False
        js_config["hideTestRequestButton"] = config.hide_test_request_button

    if config.hide_open_in_ai_links:
        js_config["hideOpenInAiLinks"] = True

    if not config.interpolate_request_variables:
        js_config["interpolateRequestVariables"] = False

    if config.hide_models:  # Default is False
        js_config["hideModels"] = config.hide_models

    if config.hide_search:  # Default is False
        js_config["hideSearch"] = config.hide_search

    if config.dark_mode is not None:  # Default is None
        js_config["darkMode"] = config.dark_mode

    if config.force_dark_mode_state:  # Default is None
        js_config["forceDarkModeState"] = config.force_dark_mode_state

    if config.hide_dark_mode_toggle:  # Default is False
        js_config["hideDarkModeToggle"] = config.hide_dark_mode_toggle

    if config.search_hot_key != SearchHotKey.K:  # Default is K
        js_config["searchHotKey"] = config.search_hot_key.value

    if config.http_clients is not None:
        js_config["httpClients"] = config.http_clients
    if config.default_http_client is not None:
        js_config["defaultHttpClient"] = config.default_http_client
    if config.hidden_clients:  # Default is []
        js_config["hiddenClients"] = config.hidden_clients

    if config.base_server_url:  # Default is empty string
        js_config["baseServerURL"] = config.base_server_url

    if config.servers:  # Default is []
        js_config["servers"] = config.servers

    if config.plugin_urls:  # Default is []
        js_config["pluginUrls"] = config.plugin_urls

    if config.default_open_all_tags:  # Default is False
        js_config["defaultOpenAllTags"] = config.default_open_all_tags

    if config.expand_all_model_sections:  # Default is False
        js_config["expandAllModelSections"] = config.expand_all_model_sections

    if config.expand_all_responses:  # Default is False
        js_config["expandAllResponses"] = config.expand_all_responses

    if not config.order_required_properties_first:  # Default is True
        js_config["orderRequiredPropertiesFirst"] = (
            config.order_required_properties_first
        )

    if config.authentication:  # Default is {}
        js_config["authentication"] = config.authentication

    if config.show_default_clients_with_sdk_installation:
        js_config["showDefaultClientsWithSdkInstallation"] = (
            config.show_default_clients_with_sdk_installation
        )

    if config.multipart_naming is not None:
        js_config["multipartNaming"] = config.multipart_naming

    if config.hide_client_button:  # Default is False
        js_config["hideClientButton"] = config.hide_client_button

    if not config.persist_selected_client:  # Default is True
        js_config["persistSelectedClient"] = config.persist_selected_client

    if config.persist_auth:  # Default is False
        js_config["persistAuth"] = config.persist_auth

    if not config.with_default_fonts:  # Default is True
        js_config["withDefaultFonts"] = config.with_default_fonts

    if config.custom_css:  # Default is empty string
        js_config["customCss"] = config.custom_css

    if config.integration:
        js_config["_integration"] = config.integration

    if config.theme != Theme.DEFAULT:  # Default is DEFAULT
        js_config["theme"] = config.theme.value

    if config.show_developer_tools != "localhost":  # Default is 'localhost'
        js_config["showDeveloperTools"] = config.show_developer_tools

    if not config.telemetry:  # Default is True
        js_config["telemetry"] = config.telemetry

    if config.agent is not None:
        js_config["agent"] = config.agent.model_dump(exclude_none=True)

    if config.localization is not None:
        js_config["localization"] = config.localization.model_dump(exclude_none=True)

    locale = config.localization.locale if config.localization is not None else None
    language = escape(_document_language(locale), quote=True)
    page_title = escape(config.title) if config.title else "Scalar"
    config_json = _inline_script_json(js_config)

    html = f"""
<!doctype html>
<html lang="{language}">
    <head>
        <title>{page_title}</title>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <link rel="shortcut icon" href="{escape(config.scalar_favicon_url, quote=True)}">
        <style>
            body {{
                margin: 0;
                padding: 0;
            }}

            {scalar_theme if config.theme.value == Theme.DEFAULT.value else ""}
        </style>
    </head>
    <body>
        <div id="app"></div>

        <!-- Load the Script -->
        <script src="{escape(config.scalar_js_url, quote=True)}"></script>

        <!-- Initialize the Scalar API Reference -->
        <script>
            Scalar.createApiReference("#app", {config_json})
        </script>
    </body>
    </html>
    """
    return HttpResponse(html)


class ScalarViewer(DocsBase):
    """Django Ninja docs viewer for Scalar API Reference.

    All configuration options are documented in the ScalarConfig model.
    You can pass configuration either as individual parameters or as a ScalarConfig instance.
    """

    def __init__(self, config: Optional[ScalarConfig] = None, **kwargs):
        """Initialize ScalarViewer.

        Args:
            config: Optional ScalarConfig instance with all settings
            **kwargs: Individual configuration parameters (see ScalarConfig for options); used for backwards compatibility

        Example:
            # Using kwargs
            viewer = ScalarViewer(title="My API", theme=Theme.MOON)

            # Using config object (preferred because type safe)
            config = ScalarConfig(title="My API", theme=Theme.MOON)
            viewer = ScalarViewer(config=config)
        """
        if config is None:
            # Set default for openapi_url when using kwargs
            if "openapi_url" not in kwargs:
                kwargs["openapi_url"] = "/api/openapi.json"
            self.config = ScalarConfig(**kwargs)
        else:
            # If both config and kwargs provided, update config with kwargs
            if kwargs:
                config_dict = config.model_dump()
                config_dict.update(kwargs)
                self.config = ScalarConfig(**config_dict)
            else:
                self.config = config

    def render_page(self, request, api):
        return get_scalar_api_reference(self.config)
