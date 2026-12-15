using System.Text;
using System.Text.RegularExpressions;

namespace Scalar.Shared.Rendering;

internal static partial class ScalarDocumentLanguage
{
    // Match the BCP 47 structure and the irregular grandfathered tags from RFC 5646.
    [GeneratedRegex(@"\A(?:(?:[a-z]{2,3}(?:-[a-z]{3}){0,3}|[a-z]{4,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|[0-9]{3}))?((?:-(?:[a-z0-9]{5,8}|[0-9][a-z0-9]{3}))*)((?:-[0-9a-wy-z](?:-[a-z0-9]{2,8})+)*)(?:-x(?:-[a-z0-9]{1,8})+)?|en-gb-oed|i-(?:ami|bnn|default|enochian|hak|klingon|lux|mingo|navajo|pwn|tao|tay|tsu)|sgn-(?:be-fr|be-nl|ch-de))\z",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex LanguageTag();

    [GeneratedRegex(@"-[0-9a-wy-z]-")]
    private static partial Regex ExtensionSingleton();

    private static bool IsLanguageTag(string candidate)
    {
        if (!Ascii.IsValid(candidate))
        {
            return false;
        }

        var match = LanguageTag().Match(candidate.ToLowerInvariant());
        if (!match.Success)
        {
            return false;
        }

        var variants = match.Groups[1].Value.Split('-');
        var extensions = ExtensionSingleton().Matches(match.Groups[2].Value);
        return variants.Length == variants.Distinct().Count() &&
               extensions.Count == extensions.Select(extension => extension.Value[1]).Distinct().Count();
    }

    internal static string Resolve(string? locale)
    {
        if (string.IsNullOrWhiteSpace(locale))
        {
            return "en";
        }

        var normalized = locale.Trim().Replace('_', '-');
        if (IsLanguageTag(normalized))
        {
            return normalized;
        }

        // A malformed tag or a POSIX locale can still identify its base language.
        var separator = normalized.AsSpan().IndexOfAny('-', '.', '@');
        var baseLanguage = separator < 0 ? normalized : normalized[..separator];
        return IsLanguageTag(baseLanguage) ? baseLanguage : "en";
    }
}
