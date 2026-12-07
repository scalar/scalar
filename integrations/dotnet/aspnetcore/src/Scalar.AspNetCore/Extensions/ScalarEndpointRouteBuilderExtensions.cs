using System.Diagnostics.CodeAnalysis;
using System.Net.Mime;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Options;
using Microsoft.Net.Http.Headers;

namespace Scalar.AspNetCore;

/// <summary>
/// Extension methods for <see cref="IEndpointRouteBuilder" /> to provide required endpoints.
/// </summary>
public static class ScalarEndpointRouteBuilderExtensions
{
    private const string DocumentName = "{documentName}";
    private const string DefaultEndpointPrefix = "/scalar";
    internal const string ScalarJavaScriptFile = "scalar.js";
    private const string ScalarJavaScriptHelperFile = "scalar.aspnetcore.js";
    private const string ScalarFavicon = "favicon.svg";

    /// <summary>
    /// Maps the Scalar API reference endpoint with the default endpoint prefix <c>"/scalar"</c>.
    /// </summary>
    /// <param name="endpoints">The <see cref="IEndpointRouteBuilder" /> to which the endpoint will be added.</param>
    /// <returns>An <see cref="IEndpointConventionBuilder" /> that can be used to further customize the endpoint.</returns>
    /// <remarks>
    /// Redirects to the trailing slash from <c>"/scalar"</c> to <c>"/scalar/"</c>.
    /// <br />
    /// You can also provide a document name as a route parameter in the browser (e.g., <c>"/scalar/v1"</c>).
    /// </remarks>
    public static IEndpointConventionBuilder MapScalarApiReference(this IEndpointRouteBuilder endpoints) =>
        endpoints.MapScalarApiReference(DefaultEndpointPrefix);

    /// <summary>
    /// Maps the Scalar API reference endpoint with the default endpoint prefix <c>"/scalar"</c> and custom options.
    /// </summary>
    /// <param name="endpoints">The <see cref="IEndpointRouteBuilder" /> to which the endpoint will be added.</param>
    /// <param name="configureOptions">An action to configure <see cref="ScalarOptions" />.</param>
    /// <returns>An <see cref="IEndpointConventionBuilder" /> that can be used to further customize the endpoint.</returns>
    /// <remarks>
    /// Redirects to the trailing slash from <c>"/scalar"</c> to <c>"/scalar/"</c>.
    /// <br />
    /// You can also provide a document name as a route parameter in the browser (e.g., <c>"/scalar/v1"</c>).
    /// </remarks>
    public static IEndpointConventionBuilder MapScalarApiReference(this IEndpointRouteBuilder endpoints, Action<ScalarOptions> configureOptions) =>
        endpoints.MapScalarApiReference(DefaultEndpointPrefix, (options, _) =>
        {
            configureOptions?.Invoke(options);
            return Task.CompletedTask;
        });

    /// <summary>
    /// Maps the Scalar API reference endpoint with the default endpoint prefix <c>"/scalar"</c> and custom options configured asynchronously.
    /// </summary>
    /// <param name="endpoints">The <see cref="IEndpointRouteBuilder" /> to which the endpoint will be added.</param>
    /// <param name="configureOptions">An asynchronous function to configure <see cref="ScalarOptions" />.</param>
    /// <returns>An <see cref="IEndpointConventionBuilder" /> that can be used to further customize the endpoint.</returns>
    /// <remarks>
    /// Redirects to the trailing slash from <c>"/scalar"</c> to <c>"/scalar/"</c>.
    /// <br />
    /// You can also provide a document name as a route parameter in the browser (e.g., <c>"/scalar/v1"</c>).
    /// </remarks>
    public static IEndpointConventionBuilder MapScalarApiReference(this IEndpointRouteBuilder endpoints, Func<ScalarOptions, Task> configureOptions) =>
        endpoints.MapScalarApiReference(DefaultEndpointPrefix, (options, _) => configureOptions(options));

    /// <summary>
    /// Maps the Scalar API reference endpoint with the default endpoint prefix <c>"/scalar"</c> and custom options, providing access to the <see cref="HttpContext" />.
    /// </summary>
    /// <param name="endpoints">The <see cref="IEndpointRouteBuilder" /> to which the endpoint will be added.</param>
    /// <param name="configureOptions">An optional action to configure <see cref="ScalarOptions" />, which includes access to the <see cref="HttpContext" />.</param>
    /// <returns>An <see cref="IEndpointConventionBuilder" /> that can be used to further customize the endpoint.</returns>
    /// <remarks>
    /// Redirects to the trailing slash from <c>"/scalar"</c> to <c>"/scalar/"</c>.
    /// <br />
    /// You can also provide a document name as a route parameter in the browser (e.g., <c>"/scalar/v1"</c>).
    /// </remarks>
    public static IEndpointConventionBuilder MapScalarApiReference(this IEndpointRouteBuilder endpoints, Action<ScalarOptions, HttpContext>? configureOptions) =>
        endpoints.MapScalarApiReference(DefaultEndpointPrefix, (options, httpContext) =>
        {
            configureOptions?.Invoke(options, httpContext);
            return Task.CompletedTask;
        });

    /// <summary>
    /// Maps the Scalar API reference endpoint with the default endpoint prefix <c>"/scalar"</c> and custom options configured asynchronously, providing access to the <see cref="HttpContext" />.
    /// </summary>
    /// <param name="endpoints">The <see cref="IEndpointRouteBuilder" /> to which the endpoint will be added.</param>
    /// <param name="configureOptions">An asynchronous function to configure <see cref="ScalarOptions" />, which includes access to the <see cref="HttpContext" />.</param>
    /// <returns>An <see cref="IEndpointConventionBuilder" /> that can be used to further customize the endpoint.</returns>
    /// <remarks>
    /// Redirects to the trailing slash from <c>"/scalar"</c> to <c>"/scalar/"</c>.
    /// <br />
    /// You can also provide a document name as a route parameter in the browser (e.g., <c>"/scalar/v1"</c>).
    /// </remarks>
    public static IEndpointConventionBuilder MapScalarApiReference(this IEndpointRouteBuilder endpoints, Func<ScalarOptions, HttpContext, Task> configureOptions) =>
        endpoints.MapScalarApiReference(DefaultEndpointPrefix, configureOptions);

    /// <summary>
    /// Maps the Scalar API reference endpoint with a custom endpoint prefix and options.
    /// </summary>
    /// <param name="endpoints">The <see cref="IEndpointRouteBuilder" /> to which the endpoint will be added.</param>
    /// <param name="endpointPrefix">The prefix for the endpoint.</param>
    /// <param name="configureOptions">An action to configure <see cref="ScalarOptions" />.</param>
    /// <returns>An <see cref="IEndpointConventionBuilder" /> that can be used to further customize the endpoint.</returns>
    /// <exception cref="ArgumentException">Thrown when the <paramref name="endpointPrefix" /> contains the <c>'{documentName}'</c> placeholder.</exception>
    /// <remarks>
    /// Redirects to the trailing slash if <paramref name="endpointPrefix" /> does not end with a slash (e.g., from <c>"/scalar"</c> to <c>"/scalar/"</c>).
    /// <br />
    /// You can also provide a document name as a route parameter in the browser (e.g., <c>"/scalar/v1"</c>).
    /// <br />
    /// The <paramref name="endpointPrefix" /> parameter allows you to customize the base path where the Scalar API reference will be served.
    /// </remarks>
    public static IEndpointConventionBuilder MapScalarApiReference(this IEndpointRouteBuilder endpoints, [StringSyntax("Route")] string endpointPrefix, Action<ScalarOptions> configureOptions) =>
        endpoints.MapScalarApiReference(endpointPrefix, (options, _) =>
        {
            configureOptions?.Invoke(options);
            return Task.CompletedTask;
        });

    /// <summary>
    /// Maps the Scalar API reference endpoint with a custom endpoint prefix and options configured asynchronously.
    /// </summary>
    /// <param name="endpoints">The <see cref="IEndpointRouteBuilder" /> to which the endpoint will be added.</param>
    /// <param name="endpointPrefix">The prefix for the endpoint.</param>
    /// <param name="configureOptions">An asynchronous function to configure <see cref="ScalarOptions" />.</param>
    /// <returns>An <see cref="IEndpointConventionBuilder" /> that can be used to further customize the endpoint.</returns>
    /// <exception cref="ArgumentException">Thrown when the <paramref name="endpointPrefix" /> contains the <c>'{documentName}'</c> placeholder.</exception>
    /// <remarks>
    /// Redirects to the trailing slash if <paramref name="endpointPrefix" /> does not end with a slash (e.g., from <c>"/scalar"</c> to <c>"/scalar/"</c>).
    /// <br />
    /// You can also provide a document name as a route parameter in the browser (e.g., <c>"/scalar/v1"</c>).
    /// <br />
    /// The <paramref name="endpointPrefix" /> parameter allows you to customize the base path where the Scalar API reference will be served.
    /// </remarks>
    public static IEndpointConventionBuilder MapScalarApiReference(this IEndpointRouteBuilder endpoints, [StringSyntax("Route")] string endpointPrefix, Func<ScalarOptions, Task> configureOptions) =>
        endpoints.MapScalarApiReference(endpointPrefix, (options, _) => configureOptions(options));

    /// <summary>
    /// Maps the Scalar API reference endpoint with a custom endpoint prefix and options, providing access to the <see cref="HttpContext" />.
    /// </summary>
    /// <param name="endpoints">The <see cref="IEndpointRouteBuilder" /> to which the endpoint will be added.</param>
    /// <param name="endpointPrefix">The prefix for the endpoint.</param>
    /// <param name="configureOptions">An optional action to configure <see cref="ScalarOptions" />, which includes access to the <see cref="HttpContext" />.</param>
    /// <returns>An <see cref="IEndpointConventionBuilder" /> that can be used to further customize the endpoint.</returns>
    /// <exception cref="ArgumentException">Thrown when the <paramref name="endpointPrefix" /> contains the <c>'{documentName}'</c> placeholder.</exception>
    /// <remarks>
    /// Redirects to the trailing slash if <paramref name="endpointPrefix" /> does not end with a slash (e.g., from <c>"/scalar"</c> to <c>"/scalar/"</c>).
    /// <br />
    /// You can also provide a document name as a route parameter in the browser (e.g., <c>"/scalar/v1"</c>).
    /// </remarks>
    public static IEndpointConventionBuilder MapScalarApiReference(this IEndpointRouteBuilder endpoints, [StringSyntax("Route")] string endpointPrefix, Action<ScalarOptions, HttpContext>? configureOptions = null) =>
        endpoints.MapScalarApiReference(endpointPrefix, (options, httpContext) =>
        {
            configureOptions?.Invoke(options, httpContext);
            return Task.CompletedTask;
        });

    /// <summary>
    /// Maps the Scalar API reference endpoint with a custom endpoint prefix and options configured asynchronously, providing access to the <see cref="HttpContext" />.
    /// </summary>
    /// <param name="endpoints">The <see cref="IEndpointRouteBuilder" /> to which the endpoint will be added.</param>
    /// <param name="endpointPrefix">The prefix for the endpoint.</param>
    /// <param name="configureOptions">An asynchronous function to configure <see cref="ScalarOptions" />, which includes access to the <see cref="HttpContext" />.</param>
    /// <returns>An <see cref="IEndpointConventionBuilder" /> that can be used to further customize the endpoint.</returns>
    /// <exception cref="ArgumentException">Thrown when the <paramref name="endpointPrefix" /> contains the <c>'{documentName}'</c> placeholder.</exception>
    /// <remarks>
    /// Redirects to the trailing slash if <paramref name="endpointPrefix" /> does not end with a slash (e.g., from <c>"/scalar"</c> to <c>"/scalar/"</c>).
    /// <br />
    /// You can also provide a document name as a route parameter in the browser (e.g., <c>"/scalar/v1"</c>).
    /// </remarks>
    public static IEndpointConventionBuilder MapScalarApiReference(this IEndpointRouteBuilder endpoints, [StringSyntax("Route")] string endpointPrefix, Func<ScalarOptions, HttpContext, Task> configureOptions) =>
        MapReference(endpoints, endpointPrefix, configureOptions, mapSectionRoutes: false);

    /// <summary>
    /// Maps the Scalar API Reference and enables direct requests to paths generated for its sections.
    /// </summary>
    /// <param name="endpoints">The endpoint builder on which to map the API Reference.</param>
    /// <param name="endpointPrefix">The route prefix for the API Reference.</param>
    /// <param name="pathRouting">Section routing options with the public base path of the API Reference.</param>
    /// <param name="configureOptions">An optional action to configure the reference for each request.</param>
    /// <returns>The convention builder for the API Reference endpoints.</returns>
    public static IEndpointConventionBuilder MapScalarApiReference(
        this IEndpointRouteBuilder endpoints, [StringSyntax("Route")] string endpointPrefix, ScalarPathRoutingOptions pathRouting, Action<ScalarOptions>? configureOptions = null)
    {
        ArgumentNullException.ThrowIfNull(pathRouting);
        var basePath = pathRouting.BasePath;

        return MapReference(endpoints, endpointPrefix, (options, _) =>
        {
            options.PathRouting = new ScalarPathRoutingOptions { BasePath = basePath };
            configureOptions?.Invoke(options);
            return Task.CompletedTask;
        }, mapSectionRoutes: true);
    }

    private static RouteGroupBuilder MapReference(
        IEndpointRouteBuilder endpoints, string endpointPrefix, Func<ScalarOptions, HttpContext, Task> configureOptions, bool mapSectionRoutes)
    {
        // Validate the endpoint prefix. The {documentName} placeholder is reserved for the '{documentName?}' route parameter.
        if (endpointPrefix.Contains(DocumentName))
        {
            throw new ArgumentException($"The endpoint prefix cannot contain the '{DocumentName}' placeholder.", nameof(endpointPrefix));
        }

        var scalarEndpointGroup = endpoints.MapGroup(endpointPrefix).ExcludeFromDescription();

        // Handle static assets
        scalarEndpointGroup.MapStaticAssetsEndpoints();

        scalarEndpointGroup.MapGet("/{documentName?}", (HttpContext context, IOptionsSnapshot<ScalarOptions> options, string? documentName) =>
            RenderReference(context, options, documentName, isSectionPath: false));
        // Register the fallback only when requested so existing host fallbacks remain eligible.
        if (mapSectionRoutes)
        {
            scalarEndpointGroup.MapGet("/{**documentName}", (HttpContext context, IOptionsSnapshot<ScalarOptions> options) =>
                RenderReference(context, options, documentName: null, isSectionPath: true)).WithOrder(int.MaxValue);
        }

        return scalarEndpointGroup;

        async Task<IResult> RenderReference(HttpContext httpContext, IOptionsSnapshot<ScalarOptions> optionsSnapshot, string? documentName, bool isSectionPath)
        {
            if (!isSectionPath && ShouldRedirectToTrailingSlash(httpContext, documentName, out var redirectUrl))
            {
                return Results.Redirect(redirectUrl);
            }

            var options = optionsSnapshot.Value;
            await configureOptions(options, httpContext);

            var pathRouting = options.UrlRouting != false && options.PathRouting?.BasePath is { } basePath && !basePath.StartsWith('#')
                ? basePath
                : null;

            if (isSectionPath && pathRouting is null)
            {
                return Results.NotFound();
            }

            // With path routing, the browser resolves the document and section using the complete URL.
            if (pathRouting is null && !string.IsNullOrEmpty(documentName))
            {
                options.Documents.Clear();
                options.AddDocument(documentName);
            }
            // If no document names or provider are provided, fallback to the default document name
            else if (options.Documents.Count == 0)
            {
                options.AddDocument("v1");
            }

            // Auto-generated values win when both are set — a per-request nonce is the secure path.
            var effectiveNonce = options.DynamicNonce
                ? ScalarNonce.Generate()
                : options.Nonce;

            if (!string.IsNullOrWhiteSpace(effectiveNonce))
            {
                httpContext.Items[ScalarOptions.NonceHttpContextItemKey] = effectiveNonce;
                // Prevent intermediaries and browsers from replaying a one-time nonce to another client.
                httpContext.Response.Headers.CacheControl = "no-store";
            }

            var applicationPath = pathRouting is not null && httpContext.Request.PathBase.HasValue
                ? httpContext.Request.PathBase.ToUriComponent()
                : null;
            var html = ScalarHtmlBuilder.BuildIndexHtml(
                options, httpContext.Request.Path, effectiveNonce, ScalarJavaScriptHelperFile, ScalarJavaScriptFile, pathRouting, applicationPath);

            return Results.Content(html, "text/html");
        }
    }

    /// <summary>
    /// Maps the endpoints for serving static assets required by the Scalar API reference.
    /// </summary>
    private static void MapStaticAssetsEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet(ScalarJavaScriptFile, static (HttpContext httpContext) => HandleStaticAsset(ScalarJavaScriptFile, httpContext, MediaTypeNames.Text.JavaScript)).AllowAnonymous();
        endpoints.MapGet(ScalarJavaScriptHelperFile, static (HttpContext httpContext) => HandleStaticAsset(ScalarJavaScriptHelperFile, httpContext, MediaTypeNames.Text.JavaScript)).AllowAnonymous();
        endpoints.MapGet(ScalarFavicon, static (HttpContext httpContext) => HandleStaticAsset(ScalarFavicon, httpContext, MediaTypeNames.Image.Svg)).AllowAnonymous();
    }

    private static IResult HandleStaticAsset(string file, HttpContext httpContext, string contentType)
    {
        httpContext.Response.Headers.CacheControl = "no-cache";

        var gzipAccepted = httpContext.Request.IsGzipAccepted();
        if (!ScalarStaticAssets.TryGetAsset(file, gzipAccepted, out var asset))
        {
            // Return 404 if the file does not exist. This should not happen because the file is embedded.
            return Results.NotFound();
        }

        httpContext.Response.Headers.Append(HeaderNames.Vary, HeaderNames.AcceptEncoding);

        var ifNoneMatch = httpContext.Request.Headers.IfNoneMatch.ToString();
        if (ifNoneMatch == asset.ETag)
        {
            asset.Stream.Dispose();
            return Results.StatusCode(StatusCodes.Status304NotModified);
        }

        if (asset.ContentEncoding is not null)
        {
            httpContext.Response.Headers.ContentEncoding = asset.ContentEncoding;
        }

        return Results.Stream(asset.Stream, contentType, entityTag: new EntityTagHeaderValue(asset.ETag, true));
    }

    private static bool ShouldRedirectToTrailingSlash(HttpContext httpContext, string? documentName, [NotNullWhen(true)] out string? redirectUrl)
    {
        redirectUrl = null;
        // Redirect to the trailing slash if the path does not end with a slash but only when the document name is not provided
        var path = httpContext.Request.Path;
        if (documentName is null && path.HasValue && !path.Value.EndsWith('/'))
        {
            var lastSlashIndex = path.Value.LastIndexOf('/');
            if (lastSlashIndex != -1)
            {
                redirectUrl = $"{path.Value[(lastSlashIndex + 1)..]}/";
            }
        }

        return redirectUrl is not null;
    }
}