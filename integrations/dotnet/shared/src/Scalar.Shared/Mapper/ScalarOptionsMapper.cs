#if SCALAR_ASPIRE
namespace Scalar.Aspire;
#elif SCALAR_AZURE_FUNCTIONS
namespace Scalar.Azure.Functions;
#elif SCALAR_AWS_LAMBDA
namespace Scalar.Aws.Lambda;
#else
namespace Scalar.AspNetCore;
#endif

internal static partial class ScalarOptionsMapper
{
    private const string DocumentName = "{documentName}";

    /// <summary>
    /// Mapping of targets to their available clients.
    /// This dictionary is auto-generated from TypeScript clients configuration.
    /// </summary>
    internal static partial Dictionary<ScalarTarget, ScalarClient[]> AvailableClientsByTarget { get; }

    internal static ScalarConfiguration ToScalarConfiguration(this ScalarOptions options)
    {
        var sources = GetSources(options);
        return new ScalarConfiguration
        {
            ProxyUrl = options.ProxyUrl,
            TrustedLocalOrigins = options.TrustedLocalOrigins,
            ExternalUrls = options.ExternalUrls,
            OAuth2RedirectUri = options.OAuth2RedirectUri,
            Localization = options.Localization,
            ShowExtensions = options.ShowExtensions,
            MultipartNaming = options.MultipartNaming,
            DefaultRequestBodyView = options.DefaultRequestBodyView,
            HideModelNames = options.HideModelNames,
            ModelsSectionLabel = options.ModelsSectionLabel,
            MaxVisibleRequestBodyProperties = options.MaxVisibleRequestBodyProperties,
            ExpandAllParameters = options.ExpandAllParameters,
            ExpandAllSchemaProperties = options.ExpandAllSchemaProperties,
            SchemaKeyboardNav = options.SchemaKeyboardNav,
            Theme = options.Theme,
            Layout = options.Layout,
            Favicon = options.Favicon,
            DarkMode = options.DarkMode,
            HideModels = options.HideModels,
            IsEditable = options.IsEditable,
            HideDarkModeToggle = options.HideDarkModeToggle,
            HideTestRequestButton = options.HideTestRequestButton,
            DefaultOpenAllTags = options.DefaultOpenAllTags,
            DefaultOpenFirstTag = options.DefaultOpenFirstTag,
            ExpandAllModelSections = options.ExpandAllModelSections,
            ExpandAllResponses = options.ExpandAllResponses,
            HideSearch = options.HideSearch,
            ForceDarkModeState = options.ForceThemeMode,
            ShowSidebar = options.ShowSidebar,
            UrlRouting = options.UrlRouting,
#if !SCALAR_ASPIRE && !SCALAR_SERVERLESS
            PathRouting = options.PathRouting,
#endif
            ShowBadgesInSidebar = options.ShowBadgesInSidebar,
            OperationTitleSource = options.OperationTitleSource,
            WithDefaultFonts = options.DefaultFonts,
            CustomCss = options.CustomCss,
            SearchHotKey = options.SearchHotKey,
            Servers = options.Servers,
            PluginUrls = options.PluginUrls,
            MetaData = options.Metadata,
            Authentication = options.Authentication,
            TagSorter = options.TagSorter,
            OperationsSorter = options.OperationSorter,
            HiddenClients = options.HiddenClients ? options.HiddenClients : GetHiddenClients(options),
            DefaultHttpClient = (object?) options.DefaultHttpClientId ?? (options.DefaultHttpClient is { } defaultClient
                ? new DefaultHttpClient { ClientKey = defaultClient.Value, TargetKey = defaultClient.Key }
                : null),
            HttpClients = options.HttpClients,
            FeaturedClients = options.FeaturedClients?
                .Select(client => $"{client.Key.ToStringFast(true)}/{client.Value.ToStringFast(true)}")
                .ToArray(),
            ShowDefaultClientsWithSdkInstallation = options.ShowDefaultClientsWithSdkInstallation,
            Integration = options.DotNetFlag ? "dotnet" : null,
            HideClientButton = options.HideClientButton,
            Sources = sources,
            BaseServerUrl = options.BaseServerUrl,
            PersistAuth = options.PersistentAuthentication,
            PersistSelectedClient = options.PersistSelectedClient,
            Telemetry = options.Telemetry,
#pragma warning disable CS0618 // Type or member is obsolete
            DocumentDownloadType = options.HideDownloadButton ? DocumentDownloadType.None : options.DocumentDownloadType,
#pragma warning restore CS0618 // Type or member is obsolete
            OrderRequiredPropertiesFirst = options.OrderRequiredPropertiesFirst,
            OrderSchemaPropertiesBy = options.SchemaPropertyOrder,
            ShowOperationId = options.ShowOperationId,
            ShowDeveloperTools = options.ShowDeveloperTools,
            Agent = options.Agent,
            Mcp = options.Mcp
        };
    }

    private static IEnumerable<ScalarSource> GetSources(ScalarOptions options)
    {
        var trimmedOpenApiRoutePattern = options.OpenApiRoutePattern.TrimStart('/');
        var trimmedAsyncApiRoutePattern = options.AsyncApiRoutePattern.TrimStart('/');

        foreach (var document in options.Documents)
        {
            var defaultPattern = document.DocumentType == DocumentType.AsyncApi ? trimmedAsyncApiRoutePattern : trimmedOpenApiRoutePattern;
            var routePattern = document.RoutePattern is null ? defaultPattern : document.RoutePattern.TrimStart('/');
            yield return new ScalarSource
            {
                Title = document.Title ?? document.Name,
                Url = routePattern.Replace(DocumentName, document.Name),
                Default = document.IsDefault,
                Authentication = document.Authentication,
                Agent = document.Agent
            };
        }
    }

    private static Dictionary<ScalarTarget, ScalarClient[]>? GetHiddenClients(ScalarOptions options)
    {
        if (options.EnabledTargets.Length == 0 && options.EnabledClients.Length == 0)
        {
            return null;
        }

        var hiddenClients = new Dictionary<ScalarTarget, ScalarClient[]>(AvailableClientsByTarget.Count);

        foreach (var (scalarTarget, scalarClients) in AvailableClientsByTarget)
        {
            if (options.EnabledTargets.Length > 0 && !options.EnabledTargets.Contains(scalarTarget))
            {
                hiddenClients[scalarTarget] = scalarClients;
                continue;
            }

            if (options.EnabledClients.Length == 0)
            {
                continue;
            }

            var clients = scalarClients.Where(x => !options.EnabledClients.Contains(x)).ToArray();

            // Only add to hidden clients if there are actually clients to hide
            if (clients.Length == 0)
            {
                continue;
            }

            hiddenClients[scalarTarget] = clients;
        }

        return hiddenClients.Count > 0 ? hiddenClients : null;
    }
}