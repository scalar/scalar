using System.Diagnostics.CodeAnalysis;

#if SCALAR_ASPIRE
namespace Scalar.Aspire;
#elif SCALAR_AZURE_FUNCTIONS
namespace Scalar.Azure.Functions;
#elif SCALAR_AWS_LAMBDA
namespace Scalar.Aws.Lambda;
#else
namespace Scalar.AspNetCore;
#endif

/// <summary>
/// Represents all available options for the Scalar API Reference.
/// Based on <a href="https://github.com/scalar/scalar/blob/main/documentation/configuration.md">Configuration</a>.
/// </summary>
public partial class ScalarOptions : IScalarAuthenticationOptions
{
    internal List<ScalarDocument> Documents { get; } = [];

    /// <summary>
    /// Controls the UI locale, text direction, and translation overrides for the API Reference and embedded API Client.
    /// </summary>
    public ScalarLocalizationOptions? Localization { get; set; }

    /// <summary>
    /// Controls which x-prefixed extension keys are displayed, in order. Unset or empty lists display no extensions; custom plugin components take precedence.
    /// </summary>
    public string[]? ShowExtensions { get; set; }

    /// <summary>
    /// Selects the naming convention for nested multipart form fields.
    /// </summary>
    public ScalarMultipartNaming? MultipartNaming { get; set; }

    /// <summary>
    /// Controls the initial editor view for structured request bodies (default: raw).
    /// </summary>
    public ScalarRequestBodyView? DefaultRequestBodyView { get; set; }

    /// <summary>
    /// Shows structural types instead of model names in schema labels and operation headings (default: false).
    /// </summary>
    public bool? HideModelNames { get; set; }

    /// <summary>
    /// Controls the label of the models section in the API Reference.
    /// </summary>
    public string? ModelsSectionLabel { get; set; }

    /// <summary>
    /// Limits initially visible top-level request body properties (default: 12). Zero shows all; invalid values fall back to 12.
    /// </summary>
    public int? MaxVisibleRequestBodyProperties { get; set; }

    /// <summary>
    /// Controls whether parameter details are expanded initially (default: true).
    /// </summary>
    public bool? ExpandAllParameters { get; set; }

    /// <summary>
    /// Controls whether nested schema properties are expanded initially (default: false). Large API descriptions may render more slowly when enabled.
    /// </summary>
    public bool? ExpandAllSchemaProperties { get; set; }

    /// <summary>
    /// Enables arrow-key navigation between schema disclosure controls.
    /// </summary>
    public bool? SchemaKeyboardNav { get; set; }

    /// <summary>
    /// Controls the path or URL to a favicon for the documentation.
    /// </summary>
    public string? Favicon { get; set; } = "favicon.svg";

    /// <summary>
    /// Controls the route pattern of the OpenAPI document.
    /// Can also be a complete URL to a remote OpenAPI document, just be aware of CORS restrictions in this case.
    /// The pattern can include the '{documentName}' placeholder which will be replaced with the document name.
    /// </summary>
    public string OpenApiRoutePattern { get; set; } = "/openapi/{documentName}.json";

    /// <summary>
    /// Controls the route pattern of the AsyncAPI document.
    /// Can also be a complete URL to a remote AsyncAPI document, just be aware of CORS restrictions in this case.
    /// The pattern can include the '{documentName}' placeholder which will be replaced with the document name.
    /// </summary>
    public string AsyncApiRoutePattern { get; set; } = "/asyncapi/{documentName}.json";

    /// <summary>
    /// Controls the proxy URL for API requests.
    /// </summary>
    [StringSyntax(StringSyntaxAttribute.Uri)]
    public string? ProxyUrl { get; set; }

    /// <summary>
    /// HTTP(S) origins treated as local for API proxy routing and OAuth authorization.
    /// </summary>
    public string[]? TrustedLocalOrigins { get; set; }

    /// <summary>
    /// Overrides the URLs of Scalar services used by the API Reference.
    /// </summary>
    public ScalarExternalUrlsOptions? ExternalUrls { get; set; }

    /// <summary>
    /// Sets the default OAuth 2.0 redirect URI for the API client.
    /// </summary>
    public string? OAuth2RedirectUri { get; set; }

    /// <summary>
    /// Controls whether the sidebar is shown (default: shown).
    /// </summary>
    public bool? ShowSidebar { get; set; }

    /// <summary>
    /// Controls whether navigation updates the browser URL and history (default: enabled).
    /// </summary>
    public bool? UrlRouting { get; set; }

#if !SCALAR_ASPIRE && !SCALAR_SERVERLESS
    /// <summary>
    /// Configures section links that use URL paths instead of hashes.
    /// </summary>
    public ScalarPathRoutingOptions? PathRouting { get; set; }
#endif

    /// <summary>
    /// Controls whether x-badges are shown in the sidebar (default: hidden).
    /// </summary>
    public bool? ShowBadgesInSidebar { get; set; }

    /// <summary>
    /// Controls whether the sidebar and search use the operation summary or path (default: <see cref="OperationTitleSource.Summary" />).
    /// </summary>
    public OperationTitleSource? OperationTitleSource { get; set; }

    /// <summary>
    /// Hides schema models and reusable AsyncAPI messages from the sidebar, search, and content.
    /// </summary>
    public bool? HideModels { get; set; }

    /// <summary>
    /// Enables the API Reference layout used by injected editors.
    /// </summary>
    public bool? IsEditable { get; set; }

    /// <summary>
    /// Controls whether the "Download OpenAPI Specification" button is hidden.
    /// </summary>
    [Obsolete($"This property is obsolete and will be removed in a future release. Please use the '{nameof(DocumentDownloadType)}' property instead.")]
    public bool HideDownloadButton { get; set; }

    /// <summary>
    /// Controls whether the "Test Request" button is hidden (default: shown).
    /// </summary>
    public bool? HideTestRequestButton { get; set; }

    /// <summary>
    /// Controls whether dark mode is enabled initially (default: disabled).
    /// </summary>
    public bool? DarkMode { get; set; }

    /// <summary>
    /// Forces the theme to always be in the specified state regardless of user preference.
    /// </summary>
    public ThemeMode? ForceThemeMode { get; set; }

    /// <summary>
    /// Controls whether the dark mode toggle is hidden (default: shown).
    /// </summary>
    public bool? HideDarkModeToggle { get; set; }

    /// <summary>
    /// Controls custom CSS passed directly to the component.
    /// </summary>
    [StringSyntax("css")]
    public string? CustomCss { get; set; }

    /// <summary>
    /// Controls the key used with CTRL/CMD to open the search modal (default: 'k').
    /// </summary>
    /// <remarks>For example, CMD+k or CTRL+k.</remarks>
    public string? SearchHotKey { get; set; }

    /// <summary>
    /// Controls the color theme (default: <see cref="ScalarTheme.Default" />).
    /// </summary>
    public ScalarTheme? Theme { get; set; }

    /// <summary>
    /// Controls the layout for the Scalar API Reference (default: <see cref="ScalarLayout.Modern" />).
    /// </summary>
    public ScalarLayout? Layout { get; set; }

    /// <summary>
    /// Controls whether to use the default fonts (default: enabled).
    /// Scalar uses the system font stack and no longer loads web fonts, so this setting has no effect.
    /// </summary>
    public bool? DefaultFonts { get; set; }

    /// <summary>
    /// Controls whether all tags are opened by default (default: only relevant tag opened).
    /// </summary>
    public bool? DefaultOpenAllTags { get; set; }

    /// <summary>
    /// Controls whether the first tag opens when the URL has no specific target (default: enabled).
    /// </summary>
    public bool? DefaultOpenFirstTag { get; set; }

    /// <summary>
    /// Controls whether all model sections are expanded by default (default: collapsed).
    /// </summary>
    public bool? ExpandAllModelSections { get; set; }

    /// <summary>
    /// Controls whether all response sections are expanded by default in operations (default: collapsed).
    /// </summary>
    public bool? ExpandAllResponses { get; set; }

    /// <summary>
    /// Controls whether the sidebar search bar is hidden (default: shown).
    /// </summary>
    public bool? HideSearch { get; set; }

    /// <summary>
    /// Controls the tag sorter for the Scalar API Reference.
    /// </summary>
    public TagSorter? TagSorter { get; set; }

    /// <summary>
    /// Controls the operation sorter for the Scalar API Reference.
    /// </summary>
    public OperationSorter? OperationSorter { get; set; }

    /// <summary>
    /// Controls whether HTTPSnippet clients are hidden from the clients menu.
    /// </summary>
    public bool HiddenClients { get; set; }

    /// <summary>
    /// Controls which HTTPSnippet clients are displayed in the clients menu.
    /// </summary>
    /// <remarks>If an empty array is sent, all options will be displayed.</remarks>
    public ScalarClient[] EnabledClients { get; set; } = [];

    /// <summary>
    /// Controls which HTTPSnippet targets are displayed in the clients menu.
    /// </summary>
    /// <remarks>If an empty array is sent, all options will be displayed.</remarks>
    public ScalarTarget[] EnabledTargets { get; set; } = [];

    /// <summary>
    /// Controls metadata information for configuring meta information out of the box.
    /// </summary>
    public IDictionary<string, string>? Metadata { get; set; }

    /// <summary>
    /// Controls authentication options for prefilling credentials.
    /// </summary>
    public ScalarAuthenticationOptions? Authentication { get; set; }

    /// <summary>
    /// Controls the default HTTP client (default: shell/curl).
    /// </summary>
    /// <remarks>Assigning this property clears <see cref="DefaultHttpClientId" />.</remarks>
    public KeyValuePair<ScalarTarget, ScalarClient>? DefaultHttpClient
    {
        get;
        set
        {
            field = value;
            DefaultHttpClientId = null;
        }
    }

    /// <summary>
    /// Controls the default code sample client by ID, such as <c>node/fetch</c>.
    /// </summary>
    /// <remarks>When set, takes precedence until <see cref="DefaultHttpClient" /> is assigned again.</remarks>
    public string? DefaultHttpClientId { get; set; }

    /// <summary>
    /// Allows the specified built-in HTTP client IDs or target wildcards, such as <c>node/undici</c> or <c>shell/*</c>.
    /// </summary>
    /// <remarks>An empty array hides all built-in clients. Other client exclusions still apply.</remarks>
    public string[]? HttpClients { get; set; }

    /// <summary>
    /// Controls which HTTP clients appear as tabs in the Client Libraries block, in order.
    /// </summary>
    /// <remarks>
    /// Leave unset to use the default featured clients. An empty array places all clients under More.
    /// Clients excluded by EnabledClients or EnabledTargets are skipped. This does not change DefaultHttpClient.
    /// </remarks>
    public KeyValuePair<ScalarTarget, ScalarClient>[]? FeaturedClients { get; set; }

    /// <summary>
    /// Controls whether built-in HTTP clients appear alongside SDK installation tabs in the introduction.
    /// </summary>
    /// <remarks>Defaults to <c>false</c>, which shows only SDK tabs when installation instructions are available.</remarks>
    public bool? ShowDefaultClientsWithSdkInstallation { get; set; }

    /// <summary>
    /// Controls the list of servers for the Scalar API Reference.
    /// </summary>
    /// <remarks>This list will override the servers defined in the OpenAPI document.</remarks>
    public IList<ScalarServer>? Servers { get; set; }

    /// <summary>
    /// Controls the URLs of ESM modules that provide additional API Reference plugins.
    /// </summary>
    /// <remarks>
    /// Each module is imported in the browser before the API Reference mounts, and its default export
    /// is registered as a plugin. The URLs must be reachable from the browser.
    /// </remarks>
    public IList<string>? PluginUrls { get; set; }

    /// <summary>
    /// Controls whether to expose 'dotnet' flag to the configuration.
    /// </summary>
    /// <remarks>
    /// This flag is used internally to indicate that the API Reference is being served from a .NET application.
    /// </remarks>
    public bool DotNetFlag { get; set; } = true;

    /// <summary>
    /// Controls whether the client button from the Reference sidebar is hidden (default: shown).
    /// </summary>
    public bool? HideClientButton { get; set; }

    /// <summary>
    /// Controls the base server URL that will be used to prefix all relative OpenAPI server URLs.
    /// </summary>
    /// <remarks>
    /// When specified, this URL will be prepended to all relative server URLs defined in the OpenAPI document.
    /// For example, if BaseServerUrl is "https://api.example.com" and a server URL in the OpenAPI document is
    /// "/api", the resulting URL will be "https://api.example.com/api". This only affects relative server URLs;
    /// absolute URLs remain unchanged.
    /// </remarks>
    [StringSyntax(StringSyntaxAttribute.Uri)]
    public string? BaseServerUrl { get; set; }

    /// <summary>
    /// Controls whether authentication state is persisted in local storage (default: not persisted).
    /// </summary>
    /// <remarks>
    /// When set to <c>true</c>, the authentication state will be stored in the browser's local storage and restored when the user returns to the page.
    /// </remarks>
    public bool? PersistentAuthentication { get; set; }

    /// <summary>
    /// Controls whether the selected code sample client is saved and restored in local storage (default: enabled).
    /// </summary>
    /// <remarks>
    /// Set to <c>false</c> to keep client selection on the current page only. Authentication persistence is configured separately.
    /// </remarks>
    public bool? PersistSelectedClient { get; set; }

    /// <summary>
    /// Controls whether telemetry is enabled (default: enabled).
    /// </summary>
    /// <remarks>
    /// Telemetry tracks only whether a request was sent through the API client.
    /// We don't track who sent the request, what request was sent, or where it was sent to.
    /// </remarks>
    public bool? Telemetry { get; set; }

    /// <summary>
    /// Controls the type of document download available for the API documentation (default: <see cref="DocumentDownloadType.Both" />).
    /// </summary>
    public DocumentDownloadType? DocumentDownloadType { get; set; }

    /// <summary>
    /// Controls whether required properties are ordered first in schema properties (default: required first).
    /// </summary>
    public bool? OrderRequiredPropertiesFirst { get; set; }

    /// <summary>
    /// Controls the ordering method for schema properties (default: <see cref="PropertyOrder.Alpha" />).
    /// </summary>
    public PropertyOrder? SchemaPropertyOrder { get; set; }

    /// <summary>
    /// Controls whether the operation ID is shown in the UI (default: <c>false</c>).
    /// </summary>
    public bool? ShowOperationId { get; set; }

    /// <summary>
    /// Controls the visibility of the developer tools toolbar.
    /// </summary>
    public DeveloperToolsVisibility? ShowDeveloperTools { get; set; }

    /// <summary>
    /// Agent Scalar (AI chat) options. Use to set a default key or disable Agent Scalar globally.
    /// </summary>
    public ScalarAgentOptions? Agent { get; set; }

    /// <summary>
    /// Model Context Protocol (MCP) options.
    /// </summary>
    /// <remarks>
    /// Configure MCP integration metadata and control whether MCP is disabled.
    /// </remarks>
    public ScalarMcpOptions? Mcp { get; set; }
}