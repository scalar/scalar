using System.Text.Json;

namespace Scalar.Shared.Tests;

public class ScalarOptionsExtensionsTests
{
    [Fact]
    public void HideOpenInAiLinks_OmitsTheDefaultAndSerializesTheOptOut()
    {
        var options = new ScalarOptions();
        var typeInfo = ScalarConfigurationSerializerContext.Default.ScalarConfiguration;
        var defaultConfiguration = JsonSerializer.SerializeToElement(options.ToScalarConfiguration(), typeInfo);
        defaultConfiguration.TryGetProperty("hideOpenInAiLinks", out _).Should().BeFalse();

        var result = options.HideOpenInAiLinks();

        result.Should().BeSameAs(options);
        var configuration = JsonSerializer.SerializeToElement(options.ToScalarConfiguration(), typeInfo);
        configuration.GetProperty("hideOpenInAiLinks").GetBoolean().Should().BeTrue();
    }

    [Fact]
    public void DisableRequestVariableInterpolation_UpdatesTheSameOptionsInstance()
    {
        var options = new ScalarOptions();

        var result = options.DisableRequestVariableInterpolation();

        result.Should().BeSameAs(options);
        options.InterpolateRequestVariables.Should().BeFalse();
    }

    [Fact]
    public void AddDocument_PreservesPositionalNullTitleCalls()
    {
        var options = new ScalarOptions().AddDocument("v1", null);
        options.Documents.Single().Title.Should().BeNull();
        options.Documents.Single().Authentication.Should().BeNull();
    }

    [Fact]
    public void AddDocument_ConfiguresAuthenticationWithoutMutatingGlobalOptions()
    {
        var options = new ScalarOptions().AddPreferredSecuritySchemes("Global");
        options.AddDocument("v1", configureDocument: document => document
            .AddPreferredSecuritySchemes("Basic")
            .AddHttpAuthentication("Basic", auth => auth.Username = "demo")
            .WithAllowedSecuritySchemes(), title: "Version 1", routePattern: "/v1.json", isDefault: true);

        options.Authentication!.PreferredSecuritySchemes.Should().Equal("Global");
        var document = options.Documents.Single();
        document.Title.Should().Be("Version 1");
        document.RoutePattern.Should().Be("/v1.json");
        document.IsDefault.Should().BeTrue();
        document.Authentication!.PreferredSecuritySchemes.Should().Equal("Basic");
        document.Authentication.AllowedSecuritySchemes.Should().BeEmpty();
        document.Authentication.SecuritySchemes!["Basic"].Should().BeOfType<ScalarHttpSecurityScheme>()
            .Which.Username.Should().Be("demo");
    }

    [Fact]
    public void Extensions_ShouldSetPropertiesCorrectly()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options
            .AddMetadata("key", "value")
            .WithDefaultHttpClient(ScalarTarget.CSharp, ScalarClient.HttpClient)
            .AddServer("https://example.com")
            .AddServer(new ScalarServer("https://example.org", "My other server"))
            .AddPluginUrl("https://example.com/plugin.js")
            .AddDocument("v1", "Version 1")
            .AddDocuments("v2", "v3")
            .AddDocuments(new ScalarDocument("v4"));

        // Assert
        options.Metadata.Should().ContainKey("key").And.ContainValue("value");
        options.DefaultHttpClient!.Value.Key.Should().Be(ScalarTarget.CSharp);
        options.DefaultHttpClient.Value.Value.Should().Be(ScalarClient.HttpClient);
        options.Servers.Should().HaveCount(2);
        options.Servers.Should().ContainSingle(x => x.Url == "https://example.com");
        options.Servers.Should().ContainSingle(x => x.Url == "https://example.org" && x.Description == "My other server");
        options.PluginUrls.Should().ContainSingle().Which.Should().Be("https://example.com/plugin.js");
        options.Documents.Should().HaveCount(4);
    }

    [Fact]
    public void AddAsyncApiDocument_ConfiguresAuthenticationWithoutMutatingGlobalOptions()
    {
        var options = new ScalarOptions().AddPreferredSecuritySchemes("Global");
        var result = options.AddAsyncApiDocument("events", title: "Events", routePattern: "/events.yaml", isDefault: true, agentKey: "agent-key",
            configureDocument: document => document
                .AddPreferredSecuritySchemes("Basic")
                .AddHttpAuthentication("Basic", auth => auth.Username = "demo")
                .WithAllowedSecuritySchemes("Basic"));

        result.Should().BeSameAs(options);
        options.Authentication!.PreferredSecuritySchemes.Should().Equal("Global");
        options.Authentication.SecuritySchemes.Should().BeNull();
        var document = options.Documents.Single();
        document.Name.Should().Be("events");
        document.Title.Should().Be("Events");
        document.RoutePattern.Should().Be("/events.yaml");
        document.IsDefault.Should().BeTrue();
        document.Agent!.Key.Should().Be("agent-key");
        document.DocumentType.Should().Be(DocumentType.AsyncApi);
        document.Authentication!.PreferredSecuritySchemes.Should().Equal("Basic");
        document.Authentication.AllowedSecuritySchemes.Should().Equal("Basic");
        document.Authentication.SecuritySchemes!["Basic"].Should().BeOfType<ScalarHttpSecurityScheme>()
            .Which.Username.Should().Be("demo");
    }

    [Fact]
    public void AddAsyncApiDocument_PreservesOriginalSignatureAndNullTitleCalls()
    {
        var options = new ScalarOptions();
        options.AddAsyncApiDocument("events", null);
        options.AddAsyncApiDocument("legacy", "Legacy", "/legacy.yaml", true, "agent-key");

        options.Documents[0].Title.Should().BeNull();
        options.Documents[0].Authentication.Should().BeNull();
        var document = options.Documents[1];
        document.Title.Should().Be("Legacy");
        document.RoutePattern.Should().Be("/legacy.yaml");
        document.IsDefault.Should().BeTrue();
        document.Agent!.Key.Should().Be("agent-key");
        document.DocumentType.Should().Be(DocumentType.AsyncApi);
        document.Authentication.Should().BeNull();
    }

    [Fact]
    public void AddAsyncApiDocument_ShouldUseDefaultAsyncApiRoutePattern()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddAsyncApiDocument("events");

        // Assert
        var document = options.Documents.Should().ContainSingle().Subject;
        document.RoutePattern.Should().BeNull();
        document.DocumentType.Should().Be(DocumentType.AsyncApi);
    }

    [Fact]
    public void AddAsyncApiDocument_ShouldUseCustomRoutePatternWhenProvided()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddAsyncApiDocument("events", routePattern: "/api/asyncapi/{documentName}.yaml");

        // Assert
        var document = options.Documents.Should().ContainSingle().Subject;
        document.RoutePattern.Should().Be("/api/asyncapi/{documentName}.yaml");
        document.DocumentType.Should().Be(DocumentType.AsyncApi);
    }

    [Fact]
    public void AddAsyncApiDocument_ShouldUseUpdatedAsyncApiRoutePatternFromOptions()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options
            .WithAsyncApiRoutePattern("/custom/{documentName}.json")
            .AddAsyncApiDocument("events");

        // Assert — the document stores no pattern; the mapper reads AsyncApiRoutePattern at configuration time
        var document = options.Documents.Should().ContainSingle().Subject;
        document.RoutePattern.Should().BeNull();
        document.DocumentType.Should().Be(DocumentType.AsyncApi);
        options.AsyncApiRoutePattern.Should().Be("/custom/{documentName}.json");
    }

    [Fact]
    public void AddAsyncApiDocuments_ShouldAddAllDocumentsWithAsyncApiType()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddAsyncApiDocuments("events", "commands");

        // Assert
        options.Documents.Should().HaveCount(2);
        options.Documents.Should().AllSatisfy(d => d.DocumentType.Should().Be(DocumentType.AsyncApi));
        options.Documents.Should().ContainSingle(d => d.Name == "events");
        options.Documents.Should().ContainSingle(d => d.Name == "commands");
    }

    [Fact]
    public void AddAsyncApiDocuments_ShouldForceAsyncApiTypeOnDocumentObjects()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act — pass documents that default to DocumentType.OpenApi; the overload coerces them to AsyncApi
        options.AddAsyncApiDocuments(
            new ScalarDocument("events", "Event Stream"),
            new ScalarDocument("commands", RoutePattern: "/messaging/{documentName}.json"));

        // Assert
        options.Documents.Should().HaveCount(2);
        options.Documents.Should().AllSatisfy(d => d.DocumentType.Should().Be(DocumentType.AsyncApi));
        options.Documents.Should().ContainSingle(d => d.Name == "events" && d.Title == "Event Stream");
        options.Documents.Should().ContainSingle(d => d.Name == "commands" && d.RoutePattern == "/messaging/{documentName}.json");
    }

    [Fact]
    public void AddAsyncApiDocument_ShouldCoexistWithOpenApiDocuments()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options
            .AddDocument("v1")
            .AddAsyncApiDocument("events");

        // Assert
        options.Documents.Should().HaveCount(2);
        options.Documents.Should().ContainSingle(d => d.Name == "v1" && d.DocumentType == DocumentType.OpenApi);
        options.Documents.Should().ContainSingle(d => d.Name == "events" && d.DocumentType == DocumentType.AsyncApi);
    }

    [Fact]
    public void WithMcpServer_ShouldPreserveDisabledFlag()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options
            .DisableMcp()
            .WithMcpServer("test-mcp", "https://mcp.example.com");

        // Assert
        options.Mcp.Should().NotBeNull();
        options.Mcp!.Disabled.Should().BeTrue();
        options.Mcp.Name.Should().Be("test-mcp");
        options.Mcp.Url.Should().Be("https://mcp.example.com");
    }

    [Fact]
    public void AddDefaultScopes_ShouldAddScopesToScheme()
    {
        // Arrange
        var options = new ScalarOptions();
        string[] scopes = ["scope1", "scope2"];

        // Act
        options.AddDefaultScopes("oauth2Scheme", scopes);

        // Assert
        options.Authentication.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().ContainKey("oauth2Scheme");
        var scheme = options.Authentication!.SecuritySchemes["oauth2Scheme"];
        scheme.Should().BeOfType<ScalarOAuth2SecurityScheme>();
        var oauth2Scheme = scheme as ScalarOAuth2SecurityScheme;
        oauth2Scheme!.DefaultScopes.Should().BeEquivalentTo(scopes);
    }

    [Fact]
    public void AddDefaultScopes_ShouldUpdateExistingScheme()
    {
        // Arrange
        var options = new ScalarOptions();
        string[] initialScopes = ["scope1"];
        string[] updatedScopes = ["scope2", "scope3"];
        options.AddDefaultScopes("oauth2Scheme", initialScopes);

        // Act
        options.AddDefaultScopes("oauth2Scheme", updatedScopes);

        // Assert
        var oauth2Scheme = options.Authentication!.SecuritySchemes!["oauth2Scheme"] as ScalarOAuth2SecurityScheme;
        oauth2Scheme!.DefaultScopes.Should().BeEquivalentTo(updatedScopes);
    }

    [Fact]
    public void AddOAuth2Flows_ShouldConfigureFlows()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddOAuth2Flows("oauth2Scheme", flows =>
        {
            flows.AuthorizationCode = new AuthorizationCodeFlow
            {
                AuthorizationUrl = "https://auth.example.com/authorize",
                TokenUrl = "https://auth.example.com/token",
                ClientId = "clientId",
                ClientSecret = "clientSecret",
                RedirectUri = "https://auth.example.com/callback",
                SelectedScopes = ["foo"],
                Token = "token",
                AdditionalQueryParameters = new Dictionary<string, string>
                {
                    ["foo"] = "bar"
                }
            };
        });

        // Assert
        options.Authentication.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().ContainKey("oauth2Scheme");
        var scheme = options.Authentication!.SecuritySchemes["oauth2Scheme"];
        scheme.Should().BeOfType<ScalarOAuth2SecurityScheme>();
        var oauth2Scheme = scheme as ScalarOAuth2SecurityScheme;
        oauth2Scheme!.Flows.Should().NotBeNull();
        oauth2Scheme.Flows!.AuthorizationCode.Should().NotBeNull();
        oauth2Scheme.Flows!.AuthorizationCode!.AuthorizationUrl.Should().Be("https://auth.example.com/authorize");
        oauth2Scheme.Flows!.AuthorizationCode!.TokenUrl.Should().Be("https://auth.example.com/token");
        oauth2Scheme.Flows!.AuthorizationCode!.ClientId.Should().Be("clientId");
        oauth2Scheme.Flows!.AuthorizationCode!.ClientSecret.Should().Be("clientSecret");
        oauth2Scheme.Flows!.AuthorizationCode!.RedirectUri.Should().Be("https://auth.example.com/callback");
        oauth2Scheme.Flows!.AuthorizationCode!.SelectedScopes.Should().Contain("foo");
        oauth2Scheme.Flows!.AuthorizationCode!.Token.Should().Be("token");
        oauth2Scheme.Flows!.AuthorizationCode!.AdditionalQueryParameters.Should().ContainKey("foo").And.ContainValue("bar");
    }

    [Fact]
    public void AddClientCredentialsFlow_ShouldConfigureClientCredentialsFlow()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddClientCredentialsFlow("oauth2Scheme", flow =>
        {
            flow.TokenUrl = "https://auth.example.com/token";
            flow.RefreshUrl = "https://auth.example.com/refresh";
            flow.ClientId = "clientId";
            flow.ClientSecret = "clientSecret";
        });

        // Assert
        options.Authentication.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().ContainKey("oauth2Scheme");
        var scheme = options.Authentication!.SecuritySchemes["oauth2Scheme"];
        scheme.Should().BeOfType<ScalarOAuth2SecurityScheme>();
        var oauth2Scheme = scheme as ScalarOAuth2SecurityScheme;
        oauth2Scheme!.Flows.Should().NotBeNull();
        oauth2Scheme.Flows!.ClientCredentials.Should().NotBeNull();
        oauth2Scheme.Flows!.ClientCredentials!.TokenUrl.Should().Be("https://auth.example.com/token");
        oauth2Scheme.Flows!.ClientCredentials!.RefreshUrl.Should().Be("https://auth.example.com/refresh");
        oauth2Scheme.Flows!.ClientCredentials!.ClientId.Should().Be("clientId");
        oauth2Scheme.Flows!.ClientCredentials!.ClientSecret.Should().Be("clientSecret");
    }

    [Fact]
    public void AddAuthorizationCodeFlow_ShouldConfigureAuthorizationCodeFlow()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddAuthorizationCodeFlow("oauth2Scheme", flow =>
        {
            flow.AuthorizationUrl = "https://auth.example.com/authorize";
            flow.TokenUrl = "https://auth.example.com/token";
            flow.RefreshUrl = "https://auth.example.com/refresh";
        });

        // Assert
        options.Authentication.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().ContainKey("oauth2Scheme");
        var scheme = options.Authentication!.SecuritySchemes["oauth2Scheme"];
        scheme.Should().BeOfType<ScalarOAuth2SecurityScheme>();
        var oauth2Scheme = scheme as ScalarOAuth2SecurityScheme;
        oauth2Scheme!.Flows.Should().NotBeNull();
        oauth2Scheme.Flows!.AuthorizationCode.Should().NotBeNull();
        oauth2Scheme.Flows!.AuthorizationCode!.AuthorizationUrl.Should().Be("https://auth.example.com/authorize");
        oauth2Scheme.Flows!.AuthorizationCode!.TokenUrl.Should().Be("https://auth.example.com/token");
        oauth2Scheme.Flows!.AuthorizationCode!.RefreshUrl.Should().Be("https://auth.example.com/refresh");
    }

    [Fact]
    public void AddImplicitFlow_ShouldConfigureImplicitFlow()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddImplicitFlow("oauth2Scheme", flow =>
        {
            flow.AuthorizationUrl = "https://auth.example.com/authorize";
            flow.RefreshUrl = "https://auth.example.com/refresh";
            flow.RedirectUri = "https://auth.example.com/callback";
        });

        // Assert
        options.Authentication.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().ContainKey("oauth2Scheme");
        var scheme = options.Authentication!.SecuritySchemes["oauth2Scheme"];
        scheme.Should().BeOfType<ScalarOAuth2SecurityScheme>();
        var oauth2Scheme = scheme as ScalarOAuth2SecurityScheme;
        oauth2Scheme!.Flows.Should().NotBeNull();
        oauth2Scheme.Flows!.Implicit.Should().NotBeNull();
        oauth2Scheme.Flows!.Implicit!.AuthorizationUrl.Should().Be("https://auth.example.com/authorize");
        oauth2Scheme.Flows!.Implicit!.RefreshUrl.Should().Be("https://auth.example.com/refresh");
        oauth2Scheme.Flows!.Implicit!.RedirectUri.Should().Be("https://auth.example.com/callback");
    }

    [Fact]
    public void AddPasswordFlow_ShouldConfigurePasswordFlow()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddPasswordFlow("oauth2Scheme", flow =>
        {
            flow.TokenUrl = "https://auth.example.com/token";
            flow.RefreshUrl = "https://auth.example.com/refresh";
            flow.ClientId = "clientId";
            flow.ClientSecret = "clientSecret";
            flow.Username = "username";
            flow.Password = "password";
        });

        // Assert
        options.Authentication.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().ContainKey("oauth2Scheme");
        var scheme = options.Authentication!.SecuritySchemes["oauth2Scheme"];
        scheme.Should().BeOfType<ScalarOAuth2SecurityScheme>();
        var oauth2Scheme = scheme as ScalarOAuth2SecurityScheme;
        oauth2Scheme!.Flows.Should().NotBeNull();
        oauth2Scheme.Flows!.Password.Should().NotBeNull();
        oauth2Scheme.Flows!.Password!.TokenUrl.Should().Be("https://auth.example.com/token");
        oauth2Scheme.Flows!.Password!.RefreshUrl.Should().Be("https://auth.example.com/refresh");
        oauth2Scheme.Flows!.Password!.ClientId.Should().Be("clientId");
        oauth2Scheme.Flows!.Password!.ClientSecret.Should().Be("clientSecret");
        oauth2Scheme.Flows!.Password!.Username.Should().Be("username");
        oauth2Scheme.Flows!.Password!.Password.Should().Be("password");
    }

    [Fact]
    public void AddApiKeyAuthentication_ShouldConfigureApiKeyAuthentication()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddApiKeyAuthentication("apiKeyScheme", header =>
        {
            header.Name = "X-API-KEY";
            header.Value = "your-api-key";
        });

        // Assert
        options.Authentication.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().ContainKey("apiKeyScheme");
        var scheme = options.Authentication!.SecuritySchemes["apiKeyScheme"];
        scheme.Should().BeOfType<ScalarApiKeySecurityScheme>();
        var apiKeyScheme = scheme as ScalarApiKeySecurityScheme;
        apiKeyScheme!.Name.Should().Be("X-API-KEY");
        apiKeyScheme.Value.Should().Be("your-api-key");
    }

    [Fact]
    public void AddHttpAuthentication_ShouldConfigureHttpAuthentication()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddHttpAuthentication("httpScheme", http =>
        {
            http.Username = "testuser";
            http.Password = "testpassword";
            http.Token = "testtoken";
        });

        // Assert
        options.Authentication.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().ContainKey("httpScheme");
        var scheme = options.Authentication!.SecuritySchemes["httpScheme"];
        scheme.Should().BeOfType<ScalarHttpSecurityScheme>();
        var httpScheme = scheme as ScalarHttpSecurityScheme;
        httpScheme!.Username.Should().Be("testuser");
        httpScheme.Password.Should().Be("testpassword");
        httpScheme.Token.Should().Be("testtoken");
    }

    [Fact]
    public void AddHttpAuthentication_ShouldUpdateExistingHttpScheme()
    {
        // Arrange
        var options = new ScalarOptions();
        options.AddHttpAuthentication("httpScheme", http =>
        {
            http.Username = "olduser";
            http.Password = "oldpassword";
        });

        // Act
        options.AddHttpAuthentication("httpScheme", http =>
        {
            http.Username = "newuser";
            http.Password = "newpassword";
        });

        // Assert
        var httpScheme = options.Authentication!.SecuritySchemes!["httpScheme"] as ScalarHttpSecurityScheme;
        httpScheme!.Username.Should().Be("newuser");
        httpScheme.Password.Should().Be("newpassword");
    }

    [Fact]
    public void MultipleAuthMethods_ShouldAllWork()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options
            .AddApiKeyAuthentication("apiKey", config => config.Name = "X-API-KEY")
            .AddHttpAuthentication("basicAuth", config =>
            {
                config.Username = "testuser";
            })
            .AddClientCredentialsFlow("oauth2", config => config.TokenUrl = "https://example.com/token")
            .AddDefaultScopes("oauth2", "read", "write");

        // Assert
        options.Authentication!.SecuritySchemes.Should().ContainKeys("apiKey", "basicAuth", "oauth2");
        options.Authentication!.SecuritySchemes["apiKey"].Should().BeOfType<ScalarApiKeySecurityScheme>();
        options.Authentication!.SecuritySchemes["basicAuth"].Should().BeOfType<ScalarHttpSecurityScheme>();
        options.Authentication!.SecuritySchemes["oauth2"].Should().BeOfType<ScalarOAuth2SecurityScheme>();

        var oauth2Scheme = options.Authentication!.SecuritySchemes["oauth2"] as ScalarOAuth2SecurityScheme;
        oauth2Scheme!.DefaultScopes.Should().BeEquivalentTo("read", "write");
        oauth2Scheme.Flows!.ClientCredentials!.TokenUrl.Should().Be("https://example.com/token");
    }

    [Fact]
    public void AddOAuth2Authentication_ShouldConfigureOAuth2Authentication()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddOAuth2Authentication("oauth2Scheme", scheme =>
        {
            scheme.DefaultScopes = ["scope1", "scope2"];
            scheme.Flows = new ScalarFlows
            {
                AuthorizationCode = new AuthorizationCodeFlow
                {
                    AuthorizationUrl = "https://example.com/authorize"
                }
            };
        });

        // Assert
        options.Authentication.Should().NotBeNull();
        options.Authentication!.SecuritySchemes.Should().ContainKey("oauth2Scheme");
        var scheme = options.Authentication!.SecuritySchemes["oauth2Scheme"];
        scheme.Should().BeOfType<ScalarOAuth2SecurityScheme>();
        var oauth2Scheme = scheme as ScalarOAuth2SecurityScheme;
        oauth2Scheme!.DefaultScopes.Should().BeEquivalentTo("scope1", "scope2");
        oauth2Scheme.Flows!.AuthorizationCode!.AuthorizationUrl.Should().Be("https://example.com/authorize");
    }

    [Fact]
    public void AddOAuth2Authentication_ShouldUpdateExistingScheme()
    {
        // Arrange
        var options = new ScalarOptions();

        // Act
        options.AddOAuth2Flows("oauth2Scheme", flows =>
        {
            flows.AuthorizationCode = new AuthorizationCodeFlow
            {
                ClientId = "clientId"
            };
        });
        options.AddAuthorizationCodeFlow("oauth2Scheme", flow =>
        {
            flow.AuthorizationUrl = "https://example.com/authorize";
        });

        options.AddOAuth2Authentication("oauth2Scheme", scheme =>
        {
            scheme.DefaultScopes = ["scope1", "scope2"];
        });

        // Assert
        var oauth2Scheme = options.Authentication!.SecuritySchemes!["oauth2Scheme"] as ScalarOAuth2SecurityScheme;
        var authorizationCodeFlow = oauth2Scheme!.Flows!.AuthorizationCode;
        authorizationCodeFlow!.ClientId.Should().Be("clientId");
        authorizationCodeFlow.AuthorizationUrl.Should().Be("https://example.com/authorize");
        oauth2Scheme.DefaultScopes.Should().BeEquivalentTo("scope1", "scope2");
    }
}