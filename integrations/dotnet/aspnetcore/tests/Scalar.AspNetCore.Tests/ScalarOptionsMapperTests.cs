namespace Scalar.AspNetCore.Tests;

public class ScalarOptionsMapperTests
{
    [Fact]
    public void ToConfiguration_PreservesDocumentAuthenticationOverrides()
    {
        var options = new ScalarOptions()
            .AddHttpAuthentication("Basic", scheme => scheme.Username = "global")
            .AddDocument("public", configureDocument: document => document
                .AddPreferredSecuritySchemes("OAuth")
                .AddAuthorizationCodeFlow("OAuth", flow => flow.ClientId = "public-client")
                .WithAllowedSecuritySchemes("OAuth"))
            .AddDocument("internal");

        var configuration = options.ToScalarConfiguration();
        var sources = configuration.Sources.ToArray();
        sources[0].Authentication!.PreferredSecuritySchemes.Should().Equal("OAuth");
        sources[0].Authentication!.AllowedSecuritySchemes.Should().Equal("OAuth");
        sources[0].Authentication!.SecuritySchemes.Should().ContainKey("OAuth");
        sources[1].Authentication.Should().BeNull();
        configuration.Authentication!.SecuritySchemes.Should().ContainSingle().Which.Key.Should().Be("Basic");

        var json = System.Text.Json.JsonSerializer.Serialize(configuration, ScalarConfigurationSerializerContext.Default.ScalarConfiguration);
        using var serialized = System.Text.Json.JsonDocument.Parse(json);
        var documentAuth = serialized.RootElement.GetProperty("sources")[0].GetProperty("authentication");
        documentAuth.GetProperty("allowedSecuritySchemes")[0].GetString().Should().Be("OAuth");
        serialized.RootElement.GetProperty("sources")[1].TryGetProperty("authentication", out _).Should().BeFalse();
    }

    [Fact]
    public void ToConfiguration_SerializesTrustedLocalOrigins()
    {
        var options = new ScalarOptions().WithTrustedLocalOrigins("http://auth.dev.internal:8080");
        var configuration = options.ToScalarConfiguration();
        var json = System.Text.Json.JsonSerializer.Serialize(configuration, ScalarConfigurationSerializerContext.Default.ScalarConfiguration);
        using var serialized = System.Text.Json.JsonDocument.Parse(json);

        serialized.RootElement.GetProperty("trustedLocalOrigins")[0].GetString().Should().Be("http://auth.dev.internal:8080");
    }

    [Fact]
    public void ToConfiguration_ShouldReturnCorrectDefaultConfiguration()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.ProxyUrl.Should().BeNull();
        configuration.TrustedLocalOrigins.Should().BeNull();
        configuration.ShowSidebar.Should().BeNull();
        configuration.OperationTitleSource.Should().BeNull();
        configuration.HideModels.Should().BeNull();
        configuration.DocumentDownloadType.Should().BeNull();
        configuration.HideTestRequestButton.Should().BeNull();
        configuration.InterpolateRequestVariables.Should().BeNull();
        configuration.DarkMode.Should().BeNull();
        configuration.ForceDarkModeState.Should().BeNull();
        configuration.HideDarkModeToggle.Should().BeNull();
        configuration.CustomCss.Should().BeNull();
        configuration.SearchHotKey.Should().BeNull();
        configuration.Servers.Should().BeNull();
        configuration.PluginUrls.Should().BeNull();
        configuration.MetaData.Should().BeNull();
        configuration.DefaultHttpClient.Should().BeNull();
        configuration.HiddenClients.Should().BeNull();
        configuration.Authentication.Should().BeNull();
        configuration.WithDefaultFonts.Should().BeNull();
        configuration.DefaultOpenAllTags.Should().BeNull();
        configuration.TagSorter.Should().BeNull();
        configuration.OperationsSorter.Should().BeNull();
        configuration.Theme.Should().BeNull();
        configuration.Integration.Should().Be("dotnet");
        configuration.Sources.Should().BeEmpty();
        configuration.PersistAuth.Should().BeNull();
        configuration.Telemetry.Should().BeNull();
        configuration.OrderRequiredPropertiesFirst.Should().BeNull();
        configuration.OrderSchemaPropertiesBy.Should().BeNull();
        configuration.ShowDeveloperTools.Should().BeNull();
        configuration.Agent.Should().BeNull();
        configuration.Mcp.Should().BeNull();
    }

    [Fact]
    public void ToConfiguration_ShouldReturnCorrectCustomConfiguration()
    {
        // Arrange
        var options = new ScalarOptions
        {
            ProxyUrl = "http://localhost:8080",
            ShowSidebar = false,
            OperationTitleSource = OperationTitleSource.Path,
            HideModels = true,
            HideTestRequestButton = true,
            InterpolateRequestVariables = false,
            DarkMode = false,
            ForceThemeMode = ThemeMode.Light,
            HideDarkModeToggle = true,
            CustomCss = "*{}",
            SearchHotKey = "o",
            Theme = ScalarTheme.Saturn,
            Layout = ScalarLayout.Classic,
            Servers = [new ScalarServer("https://example.com")],
            PluginUrls = ["https://example.com/plugin.js"],
            Metadata = new Dictionary<string, string> { ["key"] = "value" },
            DefaultHttpClient = new KeyValuePair<ScalarTarget, ScalarClient>(ScalarTarget.CSharp, ScalarClient.HttpClient),
            HiddenClients = true,
#pragma warning disable CS0618 // Type or member is obsolete
            HideDownloadButton = true,
            Authentication = new ScalarAuthenticationOptions
            {
                PreferredSecurityScheme = "my-scheme",
                ApiKey = new ApiKeyOptions
                {
                    Token = "my-token"
                }
#pragma warning restore CS0618 // Type or member is obsolete
            },
            DefaultFonts = false,
            DefaultOpenAllTags = true,
            TagSorter = TagSorter.Alpha,
            OperationSorter = OperationSorter.Method,
            DotNetFlag = false,
            HideClientButton = true,
            PersistentAuthentication = true,
            Telemetry = false,
            OrderRequiredPropertiesFirst = true,
            SchemaPropertyOrder = PropertyOrder.Alpha,
            ShowDeveloperTools = DeveloperToolsVisibility.Always,
            Mcp = new ScalarMcpOptions
            {
                Name = "My MCP",
                Url = "https://mcp.scalar.com",
                Disabled = true
            }
        };
        options.AddDocument("v2");

        // Act
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.ProxyUrl.Should().Be("http://localhost:8080");
        configuration.ShowSidebar.Should().BeFalse();
        configuration.OperationTitleSource.Should().Be(OperationTitleSource.Path);
        configuration.HideModels.Should().BeTrue();
        configuration.DocumentDownloadType.Should().Be(DocumentDownloadType.None);
        configuration.HideTestRequestButton.Should().BeTrue();
        configuration.InterpolateRequestVariables.Should().BeFalse();
        configuration.DarkMode.Should().BeFalse();
        configuration.HideDarkModeToggle.Should().BeTrue();
        configuration.CustomCss.Should().Be("*{}");
        configuration.SearchHotKey.Should().Be("o");
        configuration.Servers.Should().ContainSingle().Which.Url.Should().Be("https://example.com");
        configuration.PluginUrls.Should().ContainSingle().Which.Should().Be("https://example.com/plugin.js");
        configuration.MetaData.Should().ContainKey("key").WhoseValue.Should().Be("value");
        var defaultClient = configuration.DefaultHttpClient.Should().BeOfType<DefaultHttpClient>().Which;
        defaultClient.TargetKey.Should().Be(ScalarTarget.CSharp);
        defaultClient.ClientKey.Should().Be(ScalarClient.HttpClient);
        ((bool) configuration.HiddenClients!).Should().BeTrue();
        configuration.Authentication.Should().NotBeNull();
#pragma warning disable CS0618 // Type or member is obsolete
        configuration.Authentication!.PreferredSecurityScheme.Should().Be("my-scheme");
        configuration.Authentication.ApiKey.Should().NotBeNull();
        configuration.Authentication.ApiKey!.Token.Should().Be("my-token");
#pragma warning restore CS0618 // Type or member is obsolete
        configuration.WithDefaultFonts.Should().BeFalse();
        configuration.DefaultOpenAllTags.Should().BeTrue();
        configuration.TagSorter.Should().Be(TagSorter.Alpha);
        configuration.OperationsSorter.Should().Be(OperationSorter.Method);
        configuration.Theme.Should().Be(ScalarTheme.Saturn);
        configuration.Layout.Should().Be(ScalarLayout.Classic);
        configuration.Integration.Should().BeNull();
        configuration.HideClientButton.Should().BeTrue();
        configuration.Sources.Should().ContainSingle().Which.Url.Should().Be("openapi/v2.json");
        configuration.PersistAuth.Should().BeTrue();
        configuration.Telemetry.Should().BeFalse();
        configuration.OrderRequiredPropertiesFirst.Should().BeTrue();
        configuration.OrderSchemaPropertiesBy.Should().Be(PropertyOrder.Alpha);
        configuration.ShowDeveloperTools.Should().Be(DeveloperToolsVisibility.Always);
        configuration.Mcp.Should().NotBeNull();
        configuration.Mcp!.Name.Should().Be("My MCP");
        configuration.Mcp.Url.Should().Be("https://mcp.scalar.com");
        configuration.Mcp.Disabled.Should().BeTrue();
    }

    [Fact]
    public void GetHiddenClients_ShouldReturnNull_WhenEnabledTargetsAndEnabledClientsAreEmpty()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        var hiddenClients = options.ToScalarConfiguration().HiddenClients;

        // Assert
        hiddenClients.Should().BeNull();
    }

    [Fact]
    public void GetHiddenClients_ShouldReturnTrue_WhenHiddenClientsIsTrue()
    {
        // Arrange
        var options = new ScalarOptions { HiddenClients = true };

        // Act
        var hiddenClients = (bool) options.ToScalarConfiguration().HiddenClients!;

        // Assert
        hiddenClients.Should().BeTrue();
    }

    [Fact]
    public void GetHiddenClients_ShouldReturnFilteredClients_WhenEnabledTargetsIsNotEmpty()
    {
        // Arrange
        var options = new ScalarOptions { EnabledTargets = [ScalarTarget.CSharp] };

        // Act
        var hiddenClients = (IDictionary<ScalarTarget, ScalarClient[]>) options.ToScalarConfiguration().HiddenClients!;

        // Assert
        hiddenClients.Should().HaveCount(ScalarOptionsMapper.AvailableClientsByTarget.Count - 1);
        hiddenClients.Should().NotContainKey(ScalarTarget.CSharp);
    }

    [Fact]
    public void GetHiddenClients_ShouldReturnFilteredClients_WhenEnabledClientsIsNotEmpty()
    {
        // Arrange
        var options = new ScalarOptions { EnabledClients = [ScalarClient.HttpClient, ScalarClient.Python3] };

        // Act
        var hiddenClients = (IDictionary<ScalarTarget, ScalarClient[]>) options.ToScalarConfiguration().HiddenClients!;

        // Assert
        hiddenClients.Should().HaveCount(ScalarOptionsMapper.AvailableClientsByTarget.Count - 2);
        hiddenClients.Should().NotContainKey(ScalarTarget.Angular);
        hiddenClients.Should().NotContainKey(ScalarTarget.Fsharp);
        hiddenClients.Should().ContainKey(ScalarTarget.CSharp)
            .WhoseValue.Should().ContainSingle().Which.Should().Be(ScalarClient.RestSharp);
        hiddenClients.Should().ContainKey(ScalarTarget.Python)
            .WhoseValue.Should().BeEquivalentTo([
                ScalarClient.AioHttp,
                ScalarClient.Requests,
                ScalarClient.HttpxSync,
                ScalarClient.HttpxAsync,
            ]);
    }

    [Fact]
    public void GetHiddenClients_ShouldNotReturnTarget_WhenAllClientsAreEnabled()
    {
        // Arrange
        var options = new ScalarOptions { EnabledClients = [ScalarClient.OkHttp] }; // All Kotlin clients are enabled

        // Act
        var hiddenClients = (IDictionary<ScalarTarget, ScalarClient[]>) options.ToScalarConfiguration().HiddenClients!;

        // Assert
        hiddenClients.Should().HaveCount(ScalarOptionsMapper.AvailableClientsByTarget.Count - 1);
        hiddenClients.Should().NotContainKey(ScalarTarget.Kotlin);
    }

    [Fact]
    public void GetSources_ShouldUseCorrectPattern_WhenCustomPatternIsProvided()
    {
        // Arrange
        var options = new ScalarOptions();
        options
            .AddDocument("default")
            .AddDocument("custom", routePattern: "/external/{documentName}.json");

        // Act 
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.Sources.Should()
            .SatisfyRespectively(
                first => first.Url.Should().Be("openapi/default.json"),
                second => second.Url.Should().Be("external/custom.json")
            );
    }

    [Fact]
    public void PreferredSecurityScheme_ShouldOverridePreferredSecuritySchemes_WhenSet()
    {
        // Arrange
        var options = new ScalarOptions
        {
            // Act
            Authentication = new ScalarAuthenticationOptions
            {
#pragma warning disable CS0618 // Type or member is obsolete
                PreferredSecurityScheme = "my-scheme"
#pragma warning restore CS0618 // Type or member is obsolete
            }
        };

        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.Authentication!.PreferredSecuritySchemes.Should().ContainSingle().Which.Should().Be("my-scheme");
    }

    [Fact]
    public void ToConfiguration_ShouldMapAgent_WhenAgentDisabled()
    {
        // Arrange
        var options = new ScalarOptions
        {
            Agent = new ScalarAgentOptions { Disabled = true }
        };

        // Act
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.Agent.Should().NotBeNull();
        configuration.Agent!.Disabled.Should().BeTrue();
    }

    [Fact]
    public void ToConfiguration_ShouldMapAgent_WhenAgentKeyIsSet()
    {
        // Arrange
        var options = new ScalarOptions
        {
            Agent = new ScalarAgentOptions { Key = "my-key" }
        };

        // Act
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.Agent.Should().NotBeNull();
        configuration.Agent!.Key.Should().Be("my-key");
    }

    [Fact]
    public void ToConfiguration_ShouldMapAgentOnSource_WhenDocumentHasAgent()
    {
        // Arrange
        var options = new ScalarOptions();
        options.AddDocument("v1", agentKey: "doc-key");

        // Act
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.Sources.Should().ContainSingle().Which.Agent.Should().NotBeNull();
        configuration.Sources.Should().ContainSingle().Which.Agent!.Key.Should().Be("doc-key");
    }

    [Fact]
    public void ToConfiguration_ShouldMapMcp_WhenDisabled()
    {
        // Arrange
        var options = new ScalarOptions
        {
            Mcp = new ScalarMcpOptions { Disabled = true }
        };

        // Act
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.Mcp.Should().NotBeNull();
        configuration.Mcp!.Disabled.Should().BeTrue();
    }

    [Fact]
    public void GetSources_ShouldMapAsyncApiDocumentUrl_UsingDefaultPattern()
    {
        // Arrange
        var options = new ScalarOptions();
        options.AddAsyncApiDocument("events");

        // Act
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.Sources.Should().ContainSingle()
            .Which.Url.Should().Be("asyncapi/events.json");
    }

    [Fact]
    public void GetSources_ShouldMapAsyncApiDocumentUrl_UsingCustomPattern()
    {
        // Arrange
        var options = new ScalarOptions();
        options.WithAsyncApiRoutePattern("/api/asyncapi/{documentName}.yaml")
               .AddAsyncApiDocument("events");

        // Act
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.Sources.Should().ContainSingle()
            .Which.Url.Should().Be("api/asyncapi/events.yaml");
    }

    [Fact]
    public void GetSources_ShouldIncludeBothOpenApiAndAsyncApiDocuments()
    {
        // Arrange
        var options = new ScalarOptions();
        options.AddDocument("v1");
        options.AddAsyncApiDocument("events");

        // Act
        var configuration = options.ToScalarConfiguration();

        // Assert
        configuration.Sources.Should().HaveCount(2);
        configuration.Sources.Should().ContainSingle(s => s.Url == "openapi/v1.json");
        configuration.Sources.Should().ContainSingle(s => s.Url == "asyncapi/events.json");
    }
}
