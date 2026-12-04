using OpenTelemetry;
using OpenTelemetry.Logs;
using OpenTelemetry.Metrics;
using OpenTelemetry.Trace;
using Scalar.Aspire.Service.Endpoints;
using Scalar.Aspire.Service.Extensions;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHealthChecks();
builder.Services.AddHttpForwarderWithServiceDiscovery();
builder.Services.AddServiceDiscovery();
builder.Services.AddScalarLogger();

if (!string.IsNullOrWhiteSpace(builder.Configuration[OtlpEndpoint]))
{
    // The proxy logger can include full request and redirect URLs.
    builder.Logging.AddFilter<OpenTelemetryLoggerProvider>(ServiceCollectionExtensions.ProxyLoggerCategory, LogLevel.None);
    builder.Services.AddOpenTelemetry()
        .WithTracing(tracing => tracing.AddAspNetCoreInstrumentation().AddHttpClientInstrumentation())
        .WithMetrics(metrics => metrics.AddAspNetCoreInstrumentation().AddHttpClientInstrumentation())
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