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
/// The initial view for structured request bodies in the API client.
/// </summary>
[JsonConverter(typeof(JsonStringEnumConverter<ScalarRequestBodyView>))]
public enum ScalarRequestBodyView
{
    /// <summary>
    /// Show the raw request body editor.
    /// </summary>
    [JsonStringEnumMemberName("raw")]
    Raw,

    /// <summary>
    /// Show the schema-driven form when available.
    /// </summary>
    [JsonStringEnumMemberName("form")]
    Form
}