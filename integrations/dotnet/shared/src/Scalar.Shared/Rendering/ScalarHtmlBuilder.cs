#if !SCALAR_ASPIRE
using System.Text.Encodings.Web;
using System.Text.Json;

#if SCALAR_AZURE_FUNCTIONS
namespace Scalar.Azure.Functions;
#elif SCALAR_AWS_LAMBDA
namespace Scalar.Aws.Lambda;
#else
namespace Scalar.AspNetCore;
#endif

/// <summary>
/// Builds the HTML shell that bootstraps the Scalar API reference. This logic is hosting-agnostic so it can be
/// reused across integrations (ASP.NET Core, Azure Functions, …).
/// </summary>
internal static class ScalarHtmlBuilder
{
    private const string DocumentName = "{documentName}";

    /// <summary>
    /// Renders the HTML document that loads and initializes the Scalar API reference.
    /// </summary>
    /// <param name="options">The configured Scalar options. Documents must already be resolved.</param>
    /// <param name="requestPath">The current request path, used by the client to compute the base path.</param>
    /// <param name="nonce">The effective nonce to emit on script tags, or <c>null</c>/empty to omit it.</param>
    /// <param name="helperFileName">The file name of the integration helper script (e.g. <c>scalar.aspnetcore.js</c>).</param>
    /// <param name="standaloneFileName">The fallback file name of the standalone bundle when no bundle URL is set.</param>
    /// <param name="assetBasePath">The public path to the reference assets when serving a section deep link.</param>
    /// <param name="applicationPath">The hosting application's path prefix when known.</param>
    internal static string BuildIndexHtml(
        ScalarOptions options, string requestPath, string? nonce, string helperFileName, string standaloneFileName, string? assetBasePath = null, string? applicationPath = null)
    {
        var assetDirectory = assetBasePath is null ? null : $"/{assetBasePath.Trim('/')}".TrimEnd('/') + "/";
        var configuration = options.ToScalarConfiguration();
        if (configuration.Favicon is { Length: > 0 } favicon)
        {
            configuration.Favicon = ResolveAssetUrl(favicon);
        }

        var serializedConfiguration = JsonSerializer.Serialize(configuration, typeof(ScalarConfiguration), ScalarConfigurationSerializerContext.Default);

        var title = options.Documents.Count == 1 ? options.Title?.Replace(DocumentName, options.Documents[0].Name) : options.Title;
        var standaloneResourceUrl = ResolveAssetUrl(string.IsNullOrEmpty(options.BundleUrl) ? standaloneFileName : options.BundleUrl);
        var helperUrl = ResolveAssetUrl(helperFileName);
        var helperImport = assetDirectory is null ? $"./{helperFileName}" : helperUrl;

        var escapedRequestPath = Uri.EscapeDataString(requestPath);
        var applicationPathArgument = applicationPath is null ? string.Empty : $", '{JavaScriptEncoder.Default.Encode(applicationPath)}'";

        var nonceAttribute = string.IsNullOrWhiteSpace(nonce)
            ? string.Empty
            : $" nonce=\"{HtmlEncoder.Default.Encode(nonce)}\"";

        return
            $$"""
              <!doctype html>
              <html>
              <head>
                  <title>{{title}}</title>
                  <meta charset="utf-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1" />
                  {{options.HeadContent}}
              </head>
              <body>
                  {{options.HeaderContent}}
                  <div id="app"></div>
                  <script src="{{HtmlEncoder.Default.Encode(standaloneResourceUrl)}}"{{nonceAttribute}}></script>
                  <script type="module" src="{{HtmlEncoder.Default.Encode(helperUrl)}}"{{nonceAttribute}}></script>
                  <script type="module"{{nonceAttribute}}>
                      import { initialize } from '{{JavaScriptEncoder.Default.Encode(helperImport)}}'
                      initialize(
                      '{{escapedRequestPath}}',
                      {{options.DynamicBaseServerUrl.ToString().ToLowerInvariant()}},
                      {{serializedConfiguration}},
                      '{{options.JavaScriptConfiguration}}'{{applicationPathArgument}})
                  </script>
              </body>
              </html>
              """;

        string ResolveAssetUrl(string url) =>
            assetDirectory is null || url.StartsWith('/') || Uri.TryCreate(url, UriKind.Absolute, out _)
                ? url
                : assetDirectory + url;
    }
}
#endif