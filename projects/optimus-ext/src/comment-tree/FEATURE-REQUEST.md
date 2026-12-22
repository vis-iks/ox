# Feature request: CommentTree

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Tree` and `TreeTable` show nodes that are labels with a toggle; a discussion is a tree whose nodes
are whole comments: an author, tags, a time, a text, actions and a composer under them, a line per
level that you can hover, a branch that folds to one line with its reply count, a low-scored comment
that starts folded, and a depth limit after which "continue this thread" leads to a page of its own.
`Tree` has no per-node body, no reply composer and no depth limit; every app that has comments
builds the recursion, the lines and the folding again.

## Who needs it

The template's forum post page and the Widget Lab through `app-comment-tree`; any comments section,
review thread or ticket history.

## API

`<p-comment-tree>` here is `<ox-comment-tree>` (class `OxCommentTree`,
`optimus-ext/comment-tree`).

| Input | Type | Default | What |
|---|---|---|---|
| `comments` | `{ id, parentId, author, authorHref?, tags?, body, bodyMuted?, notice?, time, datetime?, summary?, collapsed?, highlighted?, canReply? }[]` | `[]` | Flat, siblings in the order given |
| `focusId` | `string \| null` | `null` | Starts the tree at this comment |
| `maxDepth` | `number` | `6` | Levels before "continue this thread" (needs `threadHref`) |
| `threadHref` | `(comment) => string \| null` | `null` | Where a comment's own thread opens |
| `replyingTo` | `string \| null` | `null` | The open composer's comment. Two-way |
| `idPrefix` | `string` | `comment-` | Of each comment's `id` in the page |
| `ariaLabel` | `string \| null` | translation | Name of the region |

**Outputs:** `onToggle` (`{ entry, folded }`), `onReply` (the comment), `onSubmit`
(`{ parentId, body }`, from the default composer or a slot's `submit`), `onLink`
(`{ entry, part, href, event }`: the component has no router, links are real `<a href>` and you
route the click).
**Templates:** `oxComment` (the text and notice), `oxCommentMeta` (header extras), `oxCommentActions`
(the row under a comment), `oxCommentComposer`, `oxCommentState` (in place of the tree while loading
or on an error), `oxCommentEmpty`; also as the inputs `commentTemplate`, `metaTemplate`,
`actionsTemplate`, `composerTemplate`, `stateTemplate`, `emptyTemplate`. The view of the first four:
`entry`, `depth`, `replies`, `folded`, `replying`, `href`, and the functions `toggle`, `reply`,
`cancel`, `submit(body)`, `open(event, part)`.
**Pure, exported:** `buildCommentTree`, `commentIsFolded`, `toggleId`, `continuesElsewhere`.
**Pass-through sections:** `host`, `root`, `list`, `item`, `comment`, `head`, `toggle`, `author`,
`muted`, `tag`, `time`, `body`, `text`, `notice`, `actions`, `reply`, `link`, `continue`, `composer`,
`composerInput`, `composerActions`, `empty`.
**Tokens:** `oxcommenttree.*`: radius, item spacing, `line` (indent, colour, hover colour), head and
body sizes, author, muted, highlight, continue, a background and colour per tag tone, focus ring.
**Translation:** `oxCommentTreeReply|Send|Cancel|Permalink|Continue|Replies|ReplyPlaceholder|Empty|DeletedAuthor`
and `aria.oxCommentTreeCollapse|Expand|Label`.

## Accessibility

- A `role="region"` with a name; each comment is an `article` named "author, time", in a list that nests.
- The fold toggle is a button named "Collapse thread" or "Expand thread" with `aria-expanded`.
- Reply, the permalink, the author and "continue this thread" are buttons and real links; Escape closes the default composer.
- A tag is a word, not a colour alone.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/comment-tree`.
- Unit tests in headless Chromium: `comment-tree.test.ts`.

## Open questions for the maintainers

1. A component of its own, or an item template and a depth limit for `Tree`?
2. Should voting, awards and moderation stay slots (as here) or become a documented `actions` pattern?
