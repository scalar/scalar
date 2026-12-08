using System.ComponentModel;
using System.Text.Json.Serialization;
using NetEscapades.EnumGenerators;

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
/// Represents the different themes available in Scalar.
/// </summary>
[EnumExtensions]
[JsonConverter(typeof(ScalarThemeJsonConverter))]
public enum ScalarTheme
{
    /// <summary>
    /// No theme applied.
    /// </summary>
    [Description("none")]
    None,

    /// <summary>
    /// Alternate theme.
    /// </summary>
    [Description("alternate")]
    Alternate,

    /// <summary>
    /// Default theme.
    /// </summary>
    [Description("default")]
    Default,

    /// <summary>
    /// Moon theme.
    /// </summary>
    [Description("moon")]
    Moon,

    /// <summary>
    /// Purple theme.
    /// </summary>
    [Description("purple")]
    Purple,

    /// <summary>
    /// Solarized theme.
    /// </summary>
    [Description("solarized")]
    Solarized,

    /// <summary>
    /// Blue Planet theme.
    /// </summary>
    [Description("bluePlanet")]
    BluePlanet,

    /// <summary>
    /// Saturn theme.
    /// </summary>
    [Description("saturn")]
    Saturn,

    /// <summary>
    /// Kepler theme.
    /// </summary>
    [Description("kepler")]
    Kepler,

    /// <summary>
    /// Mars theme.
    /// </summary>
    [Description("mars")]
    Mars,

    /// <summary>
    /// Deep Space theme.
    /// </summary>
    [Description("deepSpace")]
    DeepSpace,

    /// <summary>
    /// Laserwave theme.
    /// </summary>
    [Description("laserwave")]
    Laserwave,

    /// <summary>
    /// Elysia.js theme.
    /// </summary>
    [Description("elysiajs")]
    Elysiajs,

    /// <summary>
    /// Fastify theme.
    /// </summary>
    [Description("fastify")]
    Fastify,

    /// <summary>
    /// Halloween theme.
    /// </summary>
    [Description("halloween")]
    Halloween
}