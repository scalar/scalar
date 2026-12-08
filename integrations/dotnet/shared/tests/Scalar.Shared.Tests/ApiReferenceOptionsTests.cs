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
            DefaultRequestBodyView = requestBodyView
        };

        var json = SerializeConfiguration(options);

        json.GetProperty("modelsSectionLabel").GetString().Should().Be("Schemas");
        json.GetProperty("schemaKeyboardNav").GetBoolean().Should().BeTrue();
        json.GetProperty("defaultRequestBodyView").GetString().Should().Be(expectedView);
    }

    [Fact]
    public void UnsetOptions_PreserveApiReferenceDefaults()
    {
        var json = SerializeConfiguration(new ScalarOptions());

        foreach (var key in new[] { "modelsSectionLabel", "schemaKeyboardNav", "defaultRequestBodyView" })
        {
            json.TryGetProperty(key, out _).Should().BeFalse();
        }
    }

    private static JsonElement SerializeConfiguration(ScalarOptions options) =>
        JsonSerializer.SerializeToElement(options.ToScalarConfiguration(), ScalarConfigurationSerializerContext.Default.ScalarConfiguration);
}