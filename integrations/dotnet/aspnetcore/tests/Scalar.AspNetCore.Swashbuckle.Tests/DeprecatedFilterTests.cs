using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Scalar.AspNetCore.Attributes;

namespace Scalar.AspNetCore.Swashbuckle.Tests;

public class DeprecatedFilterTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task DeprecatedFilter_ShouldMarkOperationAsDeprecated()
    {
        // Arrange
        var localFactory = factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureTestServices(services => services.AddSwaggerGen(options => options.AddScalarFilters()));
            builder.Configure(options =>
            {
                options.UseRouting();
                options.UseEndpoints(endpoints =>
                {
                    endpoints.MapSwagger("/openapi/{documentName}.json");

                    endpoints.MapGet("/current", () => Results.Ok());
                    endpoints.MapGet("/legacy", [Deprecated] () => Results.Ok());
                    endpoints.MapGet("/legacy-reason", [Deprecated("Use /current")] () => Results.Ok());
                    endpoints.MapGet("/legacy-description", [Deprecated("Use /current")] () => Results.Ok()).WithDescription("Returns the old data.");
                });
            });
        });

        var client = localFactory.CreateClient();

        // Act
        var content = await client.GetStringAsync("/openapi/v1.json", TestContext.Current.CancellationToken);

        // Assert
        using var document = JsonDocument.Parse(content);
        var paths = document.RootElement.GetProperty("paths");

        paths.GetProperty("/current").GetProperty("get").TryGetProperty("deprecated", out _).Should().BeFalse();

        var legacy = paths.GetProperty("/legacy").GetProperty("get");
        legacy.GetProperty("deprecated").GetBoolean().Should().BeTrue();
        legacy.TryGetProperty("description", out _).Should().BeFalse();

        var legacyWithReason = paths.GetProperty("/legacy-reason").GetProperty("get");
        legacyWithReason.GetProperty("deprecated").GetBoolean().Should().BeTrue();
        legacyWithReason.GetProperty("description").GetString().Should().Be("Use /current");

        var legacyWithDescription = paths.GetProperty("/legacy-description").GetProperty("get");
        legacyWithDescription.GetProperty("deprecated").GetBoolean().Should().BeTrue();
        legacyWithDescription.GetProperty("description").GetString().Should().Be("Returns the old data.\n\nUse /current");
    }
}