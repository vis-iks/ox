# Addition: Terminal, history, completion, streamed and aborted answers, styled output

Status: write-up only. `app-terminal` stays in the app kit. Checked against Optimus UI 2.0.2
(`openng-optimus-ui-terminal.mjs`, its Terminal docs) and `frontend/projects/kit/src/editors/terminal/`.
The roadmap row is right; the details below say what is already there and what is not.

## What the molecule needs

`app-terminal` is a simulated terminal: it never runs anything, a page's `handler` answers each command.

- a prompt with history (Up and Down walk it, the half-typed line is kept as a draft, a repeat of the
  last command is not stored twice);
- Tab completion from a list of `candidates` (whole commands or single words; one match completes,
  several extend to the common prefix and are listed);
- output as lines of styled spans (`info`, `warn`, `error`, `success`, `dim`, `accent`);
- an answer that streams (`tail -f`, `top`): more lines arrive, a frame can replace the lot, the
  last 400 lines are kept, and Ctrl+C aborts it through an `AbortSignal` and prints `^C`; while it runs
  the prompt is read-only and marked busy;
- `clear` and Ctrl+L, a copy of the whole transcript, a failure shown as an error line (a code in the
  app, never prose from the handler);
- the output is a `role="log"` region with a name; the prompt input has its own name.

## What Terminal has

`p-terminal` (`TerminalService`, `<p-terminal welcomeMessage prompt />`) has: a prompt input, a list of
commands each with the typed text and one response, a welcome message, scroll to the end after a
response, pass-through sections for each element (`welcomeMessage`, `commandList`, `command`,
`promptLabel`, `commandValue`, `commandResponse`, `prompt`, `promptValue`). The page subscribes to
`commandHandler` and calls `sendResponse(text)`. Checked in the source:

| Wanted | In `p-terminal`? |
|---|---|
| History with Up and Down | No: `handleCommand` reacts to Enter only (`keyCode == 13`, the deprecated property) |
| Tab completion | No |
| Styled output | No: a response is one value drawn as `{{ command.response }}`, so one tone and no spans |
| More than one line per answer, appended | Not as such. `sendResponse` replaces the last command's response, so a stream works only by sending the whole text again each time |
| Abort, Ctrl+C, `^C` | No |
| A prompt that is busy while a command runs | No: the input stays editable, and a second command typed before the first is answered adds a block; every answer goes to the last block (`commands[commands.length - 1]`), so a late first answer lands on the second command |
| Clear, copy | No |
| A name for the prompt input | No `aria-label` on it; the docs say it "can be described" but the template has no input for that |
| The output as a log | Each response has `aria-live="polite"`; the list itself is not a `log` |
| Two terminals on one page | `TerminalService` is a plain `@Injectable()` that the page provides, and `p-terminal` injects it without its own provider, so two terminals under one provider hear each other's commands unless each gets its own |
| A response of `0` or `''` | Dropped: `sendResponse` and the `response` setter test `if (response)` |

## Could it be built from outside?

The history, completion, Ctrl+L and Ctrl+C parts, yes, as a directive on the prompt:
`input[oxTerminalHistory]` (history and draft), `[oxTerminalComplete]="candidates"`. The input is
`p-terminal`'s own (`pBind` section `promptValue`), found with a `ViewChild` only from inside, so a
directive would have to query the DOM (`.p-terminal-prompt-value`) from a wrapper, and write the
value through `ngModel` it does not own. It works but leans on Optimus's markup. Styled output,
streaming and abort cannot be done from outside: the response is interpolated text.

`app-terminal`'s answer to all of it is that it replaces `p-terminal`: its pure parts (`complete`,
`historyStep`, `lineText`, the span and output types) are already free of Angular, and an
`ox-terminal` would be one new component, not an addition. That is a wave-C decision, not part of
this write-up; the write-up asks Optimus for the smaller thing.

## Proposed option, if Optimus wants it

On `Terminal`:

- `history` (boolean, default `true`): Up and Down, with the draft kept;
- `completions` (`string[]`): Tab as above, with `onComplete` carrying the options so the page can
  show them its own way;
- a `response` that is lines of spans (`{ text, tone }[][]`) as well as a string, drawn with a
  `<span class="p-terminal-tone-…">` per span and a `commandResponse` template as the escape hatch;
- `sendResponse(lines, { append })` and `onAbort` (Ctrl+C), with `busy` (read-only prompt,
  `aria-busy`) until the response is final;
- `clear()` and Ctrl+L; `ariaLabel` for the prompt input, `role="log"` on the list;
- fix `if (response)` so `0` and an empty line are answers.

Strings: `aria.terminalCommand` ("Command"), `aria.terminalOutput` ("Output"),
`aria.terminalRunning` ("Running"), `terminalStopHint` ("Ctrl+C to stop"). Accessibility: the list is
a `log` (polite); the busy state is on the input; tones are never the only signal (an error line
starts with a word the page writes); the keys are the ones a terminal user expects and do not take
over Tab when nothing can be completed (focus leaves as usual).
