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
/// Configures the base path for section links in the API Reference.
/// </summary>
public sealed class ScalarPathRoutingOptions
{
    /// <summary>
    /// The public path at which the API Reference is served, including any application path base.
    /// </summary>
    public required string BasePath { get; set; }
}