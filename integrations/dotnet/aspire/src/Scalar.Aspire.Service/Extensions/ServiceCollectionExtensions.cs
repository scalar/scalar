namespace Scalar.Aspire.Service.Extensions;

internal static class ServiceCollectionExtensions
{
    internal const string ProxyLoggerCategory = "Scalar.Aspire.Service";

    internal static void AddScalarLogger(this IServiceCollection services)
    {
        services.AddSingleton<ILogger>(provider => provider.GetRequiredService<ILoggerFactory>().CreateLogger(ProxyLoggerCategory));
    }
}