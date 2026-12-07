using OpenTelemetry;
using OpenTelemetry.Logs;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using Scalar.Aspire.Service;
using Scalar.Aspire.Service.Endpoints;
using Scalar.Aspire.Service.Extensions;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHealthChecks();
builder.Services.AddHttpForwarderWithServiceDiscovery();
builder.Services.AddServiceDiscovery();
builder.Services.AddScalarLogger();

if (!string.IsNullOrWhiteSpace(builder.Configuration[OtlpEndpoint]))
{
    // Both Scalar and the framework can log unredacted proxy targets.
    builder.Logging.AddFilter<OpenTelemetryLoggerProvider>(ServiceCollectionExtensions.ProxyLoggerCategory, LogLevel.None);
    builder.Logging.AddFilter<OpenTelemetryLoggerProvider>("Yarp.ReverseProxy", LogLevel.None);
    builder.Logging.AddFilter<OpenTelemetryLoggerProvider>("Microsoft.Extensions.ServiceDiscovery", LogLevel.None);
    builder.Logging.AddFilter<OpenTelemetryLoggerProvider>("Microsoft.AspNetCore.Hosting.Diagnostics", LogLevel.None);

    // Share an instance identity across signals and allow callers to override it.
    var instanceId = Guid.NewGuid().ToString();
    builder.Services.AddOpenTelemetry()
        .ConfigureResource(resource => resource
            .AddAttributes([new KeyValuePair<string, object>("service.instance.id", instanceId)])
            .AddEnvironmentVariableDetector())
        // Proxy targets appear in the incoming query and in outgoing HTTP telemetry.
        .WithTracing(tracing => tracing.AddAspNetCoreInstrumentation(options =>
            options.Filter = context => !context.Request.Path.StartsWithSegments(RouteDefaults.ProxyEndpoint)))
        .WithMetrics(metrics => metrics.AddAspNetCoreInstrumentation())
        .UseOtlpExporter();
}

var app = builder.Build();

app.MapHealthChecks(HealthCheckEndpoint);

app.MapApiReference();
app.MapStaticAssets();
app.UseOpenApiFiles();

if (app.Configuration.GetValue<bool>(DefaultProxy))
{
    app.MapScalarProxy();
}

app.Run();

public partial class Program;