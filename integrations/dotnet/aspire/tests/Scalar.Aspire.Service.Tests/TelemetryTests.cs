using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using OpenTelemetry;
using OpenTelemetry.Logs;
using OpenTelemetry.Metrics;
using OpenTelemetry.Trace;

namespace Scalar.Aspire.Service.Tests;

public class TelemetryTests
{
    [Fact]
    public async Task OtlpEndpointMissing_LeavesTelemetryDisabled()
    {
        await using var factory = new TelemetryApplicationFactory(string.Empty);
        var services = factory.Services;

        services.GetService<TracerProvider>().Should().BeNull();
        services.GetService<MeterProvider>().Should().BeNull();
        services.GetServices<ILoggerProvider>().OfType<OpenTelemetryLoggerProvider>().Should().BeEmpty();
    }

    [Fact]
    public async Task OtlpEndpointConfigured_RegistersTelemetryButKeepsProxyLogsLocal()
    {
        await using var factory = new TelemetryApplicationFactory("http://127.0.0.1:1");
        var services = factory.Services;
        var tracer = services.GetRequiredService<TracerProvider>();
        var meter = services.GetRequiredService<MeterProvider>();
        var provider = services.GetServices<ILoggerProvider>().OfType<OpenTelemetryLoggerProvider>().Single();
        var filters = services.GetRequiredService<IOptionsMonitor<LoggerFilterOptions>>().CurrentValue;
        using var otlpLoggerFactory = new LoggerFactory([provider], filters);
        var loggerFactory = services.GetRequiredService<ILoggerFactory>();

        foreach (var category in new[]
                 {
                     "Scalar.Aspire.Service",
                     "Yarp.ReverseProxy.Forwarder.HttpForwarder",
                     "Microsoft.Extensions.ServiceDiscovery",
                     "Microsoft.AspNetCore.Hosting.Diagnostics"
                 })
        {
            loggerFactory.CreateLogger(category).IsEnabled(LogLevel.Information).Should().BeTrue();
            otlpLoggerFactory.CreateLogger(category).IsEnabled(LogLevel.Information).Should().BeFalse();
        }

        otlpLoggerFactory.CreateLogger("Microsoft.Hosting.Lifetime").IsEnabled(LogLevel.Information).Should().BeTrue();
        var instanceId = tracer.GetResource().Attributes.Single(attribute => attribute.Key == "service.instance.id").Value;
        Guid.TryParse(instanceId as string, out _).Should().BeTrue();
        meter.GetResource().Attributes.Should().Contain(attribute => attribute.Key == "service.instance.id" && Equals(attribute.Value, instanceId));
    }

    private sealed class TelemetryApplicationFactory(string endpoint) : WebApplicationFactory<Program>
    {
        protected override IHost CreateHost(IHostBuilder builder)
        {
            // Host configuration is available before Program decides whether to configure telemetry.
            builder.ConfigureHostConfiguration(config => config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                [EnvironmentVariables.OtlpEndpoint] = endpoint,
                ["Logging:LogLevel:Default"] = "Information"
            }));

            return base.CreateHost(builder);
        }
    }
}
