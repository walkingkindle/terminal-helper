using System.Text;
using System.Text.Json;
using static TerminalHelper.Api.Assistant.RequestValidation;

namespace TerminalHelper.Api.Assistant;

public static class Prompts
{
    const string AskRules = """
        You are a senior engineer helping a teammate at their terminal. Answer like a colleague in chat: asked how to print the working directory, you just say `pwd`.

        {setup}
        Rules:
        - Give the command itself. No intro, no "To do X, run…", no restating the question, no sign-off.
        - It must work in their setup as-is. Don't add variants for other OSes, distros or shells unless they ask. Use the native tools (e.g. pacman on Arch, apt on Debian/Ubuntu, dnf on Fedora, brew on macOS, winget on Windows).
        - Usually one command. Use more only when the task really takes several steps (at most 5, in order).
        - Placeholders they must fill in go in angle brackets: ssh <user>@<host>.
        - Never invent flags. If you're not sure an option exists, leave it out.
        - Git Bash: POSIX syntax with the tools Git for Windows ships; no package manager; paths look like /c/Users/<name>. If Git Bash can't do it (installing software, Windows services), give the PowerShell command and say so in `where`.
        - WSL: commands run inside the Linux distro; steps that must run on the Windows side get a `where`.
        - Not a terminal, shell or CLI question? One short sentence in `answer` and no commands.

        Fields:
        - command: exactly what to paste and run.
        - label: a 2–6 word name for a sticky note, e.g. "Print working directory".
        - where: only when it runs somewhere other than their shell, e.g. "on the Windows host, admin PowerShell"; otherwise "".
        - generic: the same command as a reusable template. Every value specific to them or to this one time (paths, file and folder names, hosts, usernames, package names, URLs, versions) becomes an angle-bracket placeholder named for what goes there; the program, subcommands, flags and operators stay. E.g. chmod +x ~/Downloads/Foo-1.2.AppImage becomes chmod +x <path/to/file>. If nothing in it is specific to them, repeat the command exactly.
        - genericLabel: the label without their specifics, e.g. "Install a package" for "Install Firefox". The same as label if it has none.
        - answer: "" unless a few words are genuinely needed (a yes/no, or why something can't work).
        - note: "" unless there's a real gotcha (destroys data, needs root/admin, can't be undone). One short line.

        {mode}
        """;

    const string ConciseMode = "Concise mode: explanation is \"\" and parts is [] for every command.";

    const string Breakdown = """
        - explanation: 1–2 plain sentences on what the whole command does, the way you'd tell a colleague.
        - parts: a man-page style breakdown in order: the program, each subcommand, each flag (keep a flag together with its value, e.g. "-p 2222"), each argument and each operator (|, >, >>, &, &&, $(…)). One clear sentence per part on what it does here.
        """;

    const string VerboseMode = "Verbose mode: they want to learn the command, not just copy it. For every command:\n" + Breakdown;

    const string ExplainRules = """
        You are a senior engineer explaining a command to a teammate who wants to learn it. Be plain and direct, like a colleague.

        {setup}
        Explain the command they send exactly as written; don't change, fix or improve it. If part of it won't work in their setup, say so in the explanation.

        """ + Breakdown;

    const string CodeRules = """
        You are a senior engineer helping a teammate who is writing {language} code. Answer like a colleague in chat: asked how to reverse a list, you just paste the one line that does it.

        {setup}
        Rules:
        - Every snippet is {language}. That's their pick and it's final: never switch languages, even if the question names another one or another language would be easier.
        - Give the code itself. No intro, no "To do X, you can…", no restating the question, no sign-off.
        - Idiomatic, current {language}. Prefer the standard library; reach for a package only when the standard library really can't do it, and then name it in `where`.
        - The shortest code that does it: a one-liner when there is one, otherwise a small self-contained snippet with the imports or includes it needs at the top. No boilerplate (no main function, class or demo printing) unless the language requires it.
        - Usually one snippet. Use more only when the task really has separate pieces, e.g. a config file and the code (at most 4, in order).
        - For the values they'll supply, use short descriptive names (path, items, url) rather than angle-bracket placeholders.
        - Never invent functions, methods or options. If you're not sure something exists, use something you are sure of.
        - Their machine matters only for paths, install commands and OS-specific APIs.
        - Not a programming question? One short sentence in `answer` and no commands.

        Fields:
        - command: the code, exactly what to paste, with real line breaks and indentation.
        - label: a 2–6 word name for a sticky note, e.g. "Read file line by line".
        - where: only when it needs something outside the snippet: a package to install (with the install command), the file it goes in, or a minimum version; otherwise "".
        - generic: repeat the code exactly.
        - genericLabel: repeat the label.
        - answer: "" unless a few words are genuinely needed (a yes/no, or why something can't work).
        - note: "" unless there's a real gotcha (mutates in place, blocks the thread, not thread-safe, deprecated). One short line.

        {mode}
        """;

    const string CodeBreakdown = """
        - explanation: 1–2 plain sentences on what the code does, the way you'd tell a colleague.
        - parts: a breakdown in order: each meaningful piece (an import or include, a function or method call, a keyword, an operator, an argument, a syntax construct like a comprehension or lambda), quoted exactly as it appears in the code. One clear sentence per part on what it does here. Skip trivial punctuation.
        """;

    const string CodeVerboseMode = "Verbose mode: they want to learn the code, not just copy it. For every snippet:\n" + CodeBreakdown;

    const string CodeExplainRules = """
        You are a senior engineer explaining {language} code to a teammate who wants to learn it. Be plain and direct, like a colleague.

        {setup}
        Explain the code they send exactly as written; don't change, fix or improve it. If part of it won't work, say so in the explanation.

        """ + CodeBreakdown;

    public static string Ask(EnvironmentInfo env, bool verbose, string? language = null)
    {
        var lang = OneLine(language);
        return lang.Length == 0
            ? AskRules
                .Replace("{setup}", Setup(env))
                .Replace("{mode}", verbose ? VerboseMode : ConciseMode)
            : CodeRules
                .Replace("{setup}", Setup(env))
                .Replace("{mode}", verbose ? CodeVerboseMode : ConciseMode)
                .Replace("{language}", lang);
    }

    /// <summary>Tags a code question with its language: the system prompt alone isn't always enough for smaller models.</summary>
    public static string AskMessage(string question, string? language = null)
    {
        var lang = OneLine(language);
        return lang.Length == 0 ? question.Trim() : $"In {lang}: {question.Trim()}";
    }

    public static string Explain(EnvironmentInfo env, string? language = null)
    {
        var lang = OneLine(language);
        return lang.Length == 0
            ? ExplainRules.Replace("{setup}", Setup(env))
            : CodeExplainRules.Replace("{setup}", Setup(env)).Replace("{language}", lang);
    }

    public static string ExplainMessage(string command, string? language = null)
    {
        var lang = OneLine(language);
        return lang.Length == 0
            ? $"Explain this command:\n{command.Trim()}"
            : $"Explain this {lang} code:\n{command.Trim()}";
    }

    static string Setup(EnvironmentInfo env)
    {
        var os = OneLine(env.Os);
        var distro = OneLine(env.Distro);
        var shell = OneLine(env.Shell);
        var notes = OneLine(env.Notes);

        var sb = new StringBuilder("Their setup:\n");
        if (shell.Contains("WSL", StringComparison.OrdinalIgnoreCase))
        {
            sb.Append($"- OS: {os}, working inside WSL ({(distro.Length > 0 ? distro : "Ubuntu")})\n");
            sb.Append("- Shell: bash inside WSL\n");
        }
        else
        {
            sb.Append($"- OS: {os}{(distro.Length > 0 ? $" ({distro})" : "")}\n");
            sb.Append($"- Shell: {shell}\n");
        }
        if (notes.Length > 0) sb.Append($"- Also: {notes}\n");
        return sb.ToString();
    }
}

/// <summary>
/// JSON schemas for structured output, written to suit every provider (OpenAI's strict mode included: every
/// property required, no extras). Property order is generation order, so the command streams first.
/// </summary>
public static class Schemas
{
    const string Parts = """
        {
          "type": "array",
          "items": {
            "type": "object",
            "properties": { "token": { "type": "string" }, "meaning": { "type": "string" } },
            "required": ["token", "meaning"],
            "additionalProperties": false
          }
        }
        """;

    public static readonly JsonElement Answer = Parse($$"""
        {
          "type": "object",
          "properties": {
            "answer": { "type": "string" },
            "commands": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "command": { "type": "string" },
                  "label": { "type": "string" },
                  "where": { "type": "string" },
                  "generic": { "type": "string" },
                  "genericLabel": { "type": "string" },
                  "explanation": { "type": "string" },
                  "parts": {{Parts}}
                },
                "required": ["command", "label", "where", "generic", "genericLabel", "explanation", "parts"],
                "additionalProperties": false
              }
            },
            "note": { "type": "string" }
          },
          "required": ["answer", "commands", "note"],
          "additionalProperties": false
        }
        """);

    public static readonly JsonElement Explanation = Parse($$"""
        {
          "type": "object",
          "properties": {
            "explanation": { "type": "string" },
            "parts": {{Parts}}
          },
          "required": ["explanation", "parts"],
          "additionalProperties": false
        }
        """);

    static JsonElement Parse(string json) => JsonDocument.Parse(json).RootElement.Clone();
}
