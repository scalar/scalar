#if !SCALAR_ASPIRE && !SCALAR_SERVERLESS
namespace Scalar.AspNetCore;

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
#endif