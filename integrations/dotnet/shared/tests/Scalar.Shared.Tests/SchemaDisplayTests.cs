using System.Text.Json;

namespace Scalar.Shared.Tests;

public class SchemaDisplayTests
{
    private static JsonElement SerializeConfiguration(ScalarOptions options) =>
        JsonSerializer.SerializeToElement(options.ToScalarConfiguration(), ScalarConfigurationSerializerContext.Default.ScalarConfiguration);

    [Fact]
    public void UnsetOptions_PreserveBrowserDefaults()
    {
        var json = SerializeConfiguration(new ScalarOptions());

        string[] keys =
        [
            "hideModelNames",
            "modelsSectionLabel",
            "maxVisibleRequestBodyProperties",
            "expandAllParameters",
            "expandAllSchemaProperties",
            "schemaKeyboardNav",
            "defaultRequestBodyView"
        ];

        foreach (var key in keys)
        {
            json.TryGetProperty(key, out _).Should().BeFalse();
        }
    }

    [Theory]
    [InlineData(true, 0, "Schemas", ScalarRequestBodyView.Form, "form")]
    [InlineData(false, 3, "Data Models", ScalarRequestBodyView.Raw, "raw")]
    [InlineData(false, -1, "Models", ScalarRequestBodyView.Form, "form")]
    public void FluentOptions_SerializeExplicitValues(
        bool enabled, int limit, string modelsSectionLabel, ScalarRequestBodyView requestBodyView, string expectedView)
    {
        var options = new ScalarOptions();

        var result = options.WithHideModelNames(enabled)
            .WithMaxVisibleRequestBodyProperties(limit)
            .WithExpandAllParameters(enabled)
            .WithExpandAllSchemaProperties(enabled)
            .WithModelsSectionLabel(modelsSectionLabel)
            .WithSchemaKeyboardNav(enabled)
            .WithDefaultRequestBodyView(requestBodyView);
        var json = SerializeConfiguration(options);

        result.Should().BeSameAs(options);
        json.GetProperty("hideModelNames").GetBoolean().Should().Be(enabled);
        json.GetProperty("maxVisibleRequestBodyProperties").GetInt32().Should().Be(limit);
        json.GetProperty("expandAllParameters").GetBoolean().Should().Be(enabled);
        json.GetProperty("expandAllSchemaProperties").GetBoolean().Should().Be(enabled);
        json.GetProperty("modelsSectionLabel").GetString().Should().Be(modelsSectionLabel);
        json.GetProperty("schemaKeyboardNav").GetBoolean().Should().Be(enabled);
        json.GetProperty("defaultRequestBodyView").GetString().Should().Be(expectedView);
    }

    [Fact]
    public void WithSchemaKeyboardNav_EnablesNavigationWhenCalledWithoutAnArgument()
    {
        var options = new ScalarOptions().WithSchemaKeyboardNav();

        SerializeConfiguration(options).GetProperty("schemaKeyboardNav").GetBoolean().Should().BeTrue();
    }
}