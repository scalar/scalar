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
/// Overrides the external service URLs used by Scalar.
/// </summary>
public sealed class ScalarExternalUrlsOptions
{
    /// <summary>
    /// Base URL of the Scalar dashboard.
    /// </summary>
    public string? DashboardUrl { get; set; }

    /// <summary>
    /// Base URL of the Scalar registry.
    /// </summary>
    public string? RegistryUrl { get; set; }

    /// <summary>
    /// Base URL of the Scalar proxy service.
    /// </summary>
    public string? ProxyUrl { get; set; }

    /// <summary>
    /// Base URL of the Scalar API service.
    /// </summary>
    public string? ApiBaseUrl { get; set; }
}