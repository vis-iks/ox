# Feature request: StackTrace

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

An error's stack trace is text, and dozens of its lines are the framework's. Shown whole in a
`<pre>` the one line that matters (your code) is lost; hiding library frames needs the text parsed
for three common shapes (V8, Java, Go). No Optimus component reads a trace, folds the library runs,
or opens a frame to the source around its line.

## Who needs it

The template's log detail (the stack of an entry), through `app-stack-trace`; any error report,
crash dialog or support screen.

## API

`<p-stack-trace>` here is `<ox-stack-trace>` (class `OxStackTrace`, `optimus-ext/stack-trace`).

| Input | Type | Default | What |
|---|---|---|---|
| `trace` | `string` | `''` | As an error prints it |
| `appPrefixes` | `string[]` | `[]` | Packages or folders of your code; well-known library paths decide otherwise |
| `sources` | `Record<string, string> \| null` | `null` | Source text by file, for the snippet under an app frame |
| `contextLines` | `number` | `3` | Source lines above and below |
| `showLibrary` | `boolean` | `false` | Two-way: the library runs are open |
| `showToolbar` | `boolean` | `true` | The library toggle and the copy button |

**Outputs:** `onCopy` (`{ text, copied }`).
**Templates:** `oxStackFrame` (a frame's kind, function and location: `StackFrameView` with `frame`,
`kind`, `name`, `location`, `app`); also as the input `frameTemplate`, for a wrapper.
**Pure, exported:** `parseStackTrace(text, appPrefixes)`, `groupFrames(frames)`, `frameLocation`,
`snippetLines`, `sourceOf`.
**Pass-through sections:** `host`, `root`, `bar`, `toggle`, `spacer`, `status`, `copy`, `body`,
`message`, `none`, `frames`, `group`, `fold`, `frame`, `separator`, `kind`, `fn`, `location`,
`snippet`, `snippetLine`, `snippetNumber`.
**Tokens:** `oxstacktrace.*`: surface, `message`, `frame`, `app`, `separator`, `kind`, `location`,
`snippet`, `status`.
**Translation:** `oxStackTraceShowLibrary|HideLibrary|LibraryFrames|App|Library|Anonymous|NoFrames|Copied|CopyFailed`
and `aria.oxStackTraceCopy|Source`.

## Accessibility

- Frames are an ordered list; the folds and the source snippets are native `details` and `summary`, so Enter and Space open them.
- A frame says "App" or "Library" in words, not only by an accent border; the copy result is a live status.
- A source snippet has a name ("Source of file").

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/stack-trace`.
- Unit tests in headless Chromium: `stack-trace.test.ts`.

## Open questions for the maintainers

1. A component of its own, or is the parser (`parseStackTrace`) a utility Optimus should offer separately?
2. Should Python and .NET traces be read as well?
