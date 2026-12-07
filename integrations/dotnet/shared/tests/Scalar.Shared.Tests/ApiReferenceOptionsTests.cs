using System.Text.Json;

namespace Scalar.Shared.Tests;

public class ApiReferenceOptionsTests
{
    [Theory]
    [InlineData(ScalarRequestBodyView.Form, "form")]
    [InlineData(ScalarRequestBodyView.Raw, "raw")]
    public void ConfiguredOptions_SerializeUsingApiReferenceKeys(ScalarRequestBodyView requestBodyView, string expectedView)
    {
        var options = new ScalarOptions
        {
            ModelsSectionLabel = "Schemas",
            SchemaKeyboardNav = true,
            DefaultRequestBodyView = requestBodyView,
            IsEditable = true,
            UrlRouting = false,
            PathRouting = new ScalarPathRoutingOptions { BasePath = "/docs" },
            ExternalUrls = new ScalarExternalUrlsOptions { RegistryUrl = "https://registry.example.com" },
            OAuth2RedirectUri = "myapp://oauth/callback"
        };

        var json = SerializeConfiguration(options);

        json.GetProperty("modelsSectionLabel").GetString().Should().Be("Schemas");
        json.GetProperty("schemaKeyboardNav").GetBoolean().Should().BeTrue();
        json.GetProperty("defaultRequestBodyView").GetString().Should().Be(expectedView);
        json.GetProperty("isEditable").GetBoolean().Should().BeTrue();
        json.GetProperty("urlRouting").GetBoolean().Should().BeFalse();
        json.GetProperty("pathRouting").GetProperty("basePath").GetString().Should().Be("/docs");
        var externalUrls = json.GetProperty("externalUrls");
        externalUrls.GetProperty("registryUrl").GetString().Should().Be("https://registry.example.com");
        externalUrls.TryGetProperty("dashboardUrl", out _).Should().BeFalse();
        json.GetProperty("oauth2RedirectUri").GetString().Should().Be("myapp://oauth/callback");
    }

    [Fact]
    public void UnsetOptions_PreserveApiReferenceDefaults()
    {
        var json = SerializeConfiguration(new ScalarOptions());

        foreach (var key in new[] { "modelsSectionLabel", "schemaKeyboardNav", "defaultRequestBodyView", "isEditable", "urlRouting", "pathRouting", "externalUrls", "oauth2RedirectUri" })
        {
            json.TryGetProperty(key, out _).Should().BeFalse();
        }
    }

    private static JsonElement SerializeConfiguration(ScalarOptions options) =>
        JsonSerializer.SerializeToElement(options.ToScalarConfiguration(), ScalarConfigurationSerializerContext.Default.ScalarConfiguration);
}