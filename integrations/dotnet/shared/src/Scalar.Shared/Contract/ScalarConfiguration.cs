using System.Text.Json.Serialization;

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
/// Internal representation of the configuration for the Scalar API reference.
/// Based on <a href="https://github.com/scalar/scalar/blob/main/documentation/configuration.md">Configuration</a>.
/// </summary>
internal sealed class ScalarConfiguration
{
    public required string? ProxyUrl { get; init; }

    public required string[]? TrustedLocalOrigins { get; init; }

    public required ScalarExternalUrlsOptions? ExternalUrls { get; init; }

    [JsonPropertyName("oauth2RedirectUri")]
    public required string? OAuth2RedirectUri { get; init; }

    public required ScalarLocalizationOptions? Localization { get; init; }

    public required string[]? ShowExtensions { get; init; }

    public required ScalarMultipartNaming? MultipartNaming { get; init; }

    public required ScalarRequestBodyView? DefaultRequestBodyView { get; init; }

    public required bool? HideModelNames { get; init; }

    public required string? ModelsSectionLabel { get; init; }

    public required int? MaxVisibleRequestBodyProperties { get; init; }

    public required bool? ExpandAllParameters { get; init; }

    public required bool? ExpandAllSchemaProperties { get; init; }

    public required bool? SchemaKeyboardNav { get; init; }

    public required bool? ShowSidebar { get; init; }

    public required bool? UrlRouting { get; init; }

#if !SCALAR_ASPIRE && !SCALAR_SERVERLESS
    public required ScalarPathRoutingOptions? PathRouting { get; init; }
#endif

    public required bool? ShowBadgesInSidebar { get; init; }

    public required OperationTitleSource? OperationTitleSource { get; init; }

    public required bool? HideModels { get; init; }

    public required bool? IsEditable { get; init; }

    public required bool? HideTestRequestButton { get; init; }

    public required bool? DarkMode { get; init; }

    public required ThemeMode? ForceDarkModeState { get; init; }

    public required bool? HideDarkModeToggle { get; init; }

    public required string? CustomCss { get; init; }

    public required string? SearchHotKey { get; init; }

    public required IEnumerable<ScalarServer>? Servers { get; init; }

    public required IEnumerable<string>? PluginUrls { get; init; }

    public required IDictionary<string, string>? MetaData { get; init; }

    /// <remarks>A client ID or a legacy target/client pair.</remarks>
    public required object? DefaultHttpClient { get; init; }

    public required string[]? HttpClients { get; init; }

    public required string[]? FeaturedClients { get; init; }

    public required bool? ShowDefaultClientsWithSdkInstallation { get; init; }

    /// <remarks>
    /// This could be a dictionary of <see cref="ScalarTarget" /> and <see cref="ScalarClient" /> arrays or a boolean if all clients are hidden.
    /// </remarks>
    public required object? HiddenClients { get; init; }

    public required ScalarAuthenticationOptions? Authentication { get; init; }

    public required bool? WithDefaultFonts { get; init; }

    public required bool? DefaultOpenAllTags { get; init; }

    public required bool? DefaultOpenFirstTag { get; init; }

    public required bool? ExpandAllModelSections { get; init; }

    public required bool? ExpandAllResponses { get; init; }

    public required bool? HideSearch { get; init; }

    [JsonPropertyName("tagsSorter")]
    public required TagSorter? TagSorter { get; init; }

    public required OperationSorter? OperationsSorter { get; init; }

    public required ScalarTheme? Theme { get; init; }

    public required ScalarLayout? Layout { get; init; }

    public required string? Favicon { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.Never)]
    [JsonPropertyName("_integration")]
    public required string? Integration { get; init; }

    public required bool? HideClientButton { get; init; }

    public required IEnumerable<ScalarSource> Sources { get; init; }

    [JsonPropertyName("baseServerURL")]
    public required string? BaseServerUrl { get; init; }

    public required bool? PersistAuth { get; init; }

    public required bool? PersistSelectedClient { get; init; }

    public required bool? Telemetry { get; init; }

    public required DocumentDownloadType? DocumentDownloadType { get; init; }

    public required bool? OrderRequiredPropertiesFirst { get; init; }

    public required PropertyOrder? OrderSchemaPropertiesBy { get; init; }

    public required bool? ShowOperationId { get; init; }

    public required DeveloperToolsVisibility? ShowDeveloperTools { get; init; }

    public required ScalarAgentOptions? Agent { get; init; }

    public required ScalarMcpOptions? Mcp { get; init; }
}

[JsonSerializable(typeof(ScalarConfiguration))]
[JsonSerializable(typeof(DefaultHttpClient))]
[JsonSerializable(typeof(Dictionary<ScalarTarget, ScalarClient[]>))] // Type of hidden clients
[JsonSourceGenerationOptions(DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
internal sealed partial class ScalarConfigurationSerializerContext : JsonSerializerContext;