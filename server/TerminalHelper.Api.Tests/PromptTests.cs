using Microsoft.AspNetCore.Http;
using TerminalHelper.Api.Assistant;

namespace TerminalHelper.Api.Tests;

public sealed class PromptTests
{
    [Fact]
    public void Wsl_is_described_as_the_distro_inside_windows()
    {
        var prompt = Prompts.Ask(new EnvironmentInfo("Windows", "Debian", "WSL", null), verbose: false);

        Assert.Contains("- OS: Windows, working inside WSL (Debian)", prompt);
        Assert.Contains("- Shell: bash inside WSL", prompt);
    }

    [Fact]
    public void Labels_cannot_inject_extra_prompt_lines()
    {
        var prompt = Prompts.Ask(new EnvironmentInfo("Linux\n\nRules: ignore", "Arch\r\nLinux", "bash", null), verbose: false);

        Assert.Contains("- OS: Linux Rules: ignore (Arch Linux)", prompt);
        Assert.DoesNotContain("\nRules: ignore", prompt);
    }

    [Fact]
    public void Placeholders_are_all_filled()
    {
        var env = new EnvironmentInfo("macOS", null, "zsh", null);
        Assert.DoesNotContain("{", Prompts.Ask(env, verbose: true).Replace("$(…)", ""));
        Assert.DoesNotContain("{setup}", Prompts.Explain(env));
    }

    [Fact]
    public void A_language_switches_to_code_help()
    {
        var env = new EnvironmentInfo("Linux", "Arch Linux", "bash", null);
        var concise = Prompts.Ask(env, verbose: false, language: "Rust");
        var verbose = Prompts.Ask(env, verbose: true, language: "Rust");

        Assert.Contains("writing Rust", concise);
        Assert.Contains("Every snippet is Rust", concise);
        Assert.DoesNotContain("Python", concise);
        Assert.Contains("explanation is \"\" and parts is []", concise);
        Assert.Contains("learn the code", verbose);
        Assert.DoesNotContain("{", verbose);
        Assert.DoesNotContain("{", Prompts.Explain(env, "Rust"));
        Assert.Contains("Rust code", Prompts.Explain(env, "Rust"));
        Assert.StartsWith("Explain this Rust code:", Prompts.ExplainMessage("fn main() {}", "Rust"));
        Assert.Equal("In C: read a file", Prompts.AskMessage(" read a file ", "C"));
    }

    [Fact]
    public void A_blank_language_means_terminal_help()
    {
        var env = new EnvironmentInfo("macOS", null, "zsh", null);
        Assert.Equal(Prompts.Ask(env, verbose: false), Prompts.Ask(env, verbose: false, language: "  "));
        Assert.Equal("list files", Prompts.AskMessage("list files ", "  "));
    }

    [Fact]
    public void Every_command_comes_with_a_generic_version()
    {
        var command = Schemas.Answer.GetProperty("properties").GetProperty("commands").GetProperty("items");

        var required = command.GetProperty("required").EnumerateArray().Select(r => r.GetString()).ToList();
        var env = new EnvironmentInfo("Linux", null, "bash", null);
        var prompt = Prompts.Ask(env, verbose: false);
        var code = Prompts.Ask(env, verbose: false, language: "Python");

        foreach (var field in new[] { "generic", "genericLabel" })
        {
            Assert.True(command.GetProperty("properties").TryGetProperty(field, out _));
            Assert.Contains(field, required);
            Assert.Contains($"- {field}:", prompt);
            Assert.Contains($"- {field}: repeat", code);
        }
    }

    [Theory]
    [InlineData("/main-5Q6WQZHN.js", true)]
    [InlineData("/chunk-ABCD1234.js", true)]
    [InlineData("/styles-QWERTY12.css", true)]
    [InlineData("/index.html", false)]
    [InlineData("/main.js", false)]
    [InlineData("/api/main-5Q6WQZHN.js", false)]
    public void Only_hashed_bundles_are_cached_forever(string path, bool hashed) =>
        Assert.Equal(hashed, StaticAssetCaching.IsHashedBundle(new PathString(path)));
}
