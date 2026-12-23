# Templates

Five applications built with overlake, to copy and make your own. See them
running under Templates in Storybook.

| Template                           | Take it for                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| [Dispatch](dispatch/README.md)     | Records with a state, an owner and a priority. The plainest, and a good first. |
| [Post room](post-room/README.md)   | Things that arrive and are dealt with one at a time.                           |
| [Goods yard](goods-yard/README.md) | Several kinds of record that refer to each other, in tables, with a form.      |
| [Ridership](ridership/README.md)   | A report: figures, a chart, and lists that narrow it.                          |
| [Signal box](signal-box/README.md) | A log that keeps arriving. The most ambitious.                                 |

## Get one

Copy its folder. It is your code from then on, and overlake does not update it.

```bash
cp -r node_modules/overlake/templates/dispatch src/dispatch
```

It needs these packages:

```bash
pnpm add overlake @atom.io/spa atom.io @floating-ui/dom
```

SPA compiles your `.tsx`, so its plugin goes in `vite.config.ts`:

```ts
import spa from "@atom.io/spa/vite"
import { defineConfig } from "vite"

export default defineConfig({ plugins: [spa()] })
```

And these go in `tsconfig.json`, under `compilerOptions`:

```json
{
	"allowImportingTsExtensions": true,
	"jsx": "react-jsx",
	"jsxImportSource": "@atom.io/spa",
	"module": "ESNext",
	"moduleResolution": "Bundler",
	"noEmit": true,
	"types": ["vite/client"]
}
```

Then draw it, with its sample, to see that it works:

```tsx
import "overlake/globals.css"
import "overlake/components.css"

import { render } from "@atom.io/spa"

import { Dispatch } from "./dispatch/Dispatch.tsx"
import { openSample } from "./dispatch/sample.ts"

openSample()
render(Dispatch, document.body)
```

## How each is laid out

Every template has the same files:

| File         | What is in it                                                                   |
| ------------ | ------------------------------------------------------------------------------- |
| `<App>.tsx`  | **Open this first.** Everything that can be done, as one list, and the columns. |
| `data.ts`    | What a record is, and how its values are written.                               |
| `state.ts`   | The records, what is in view, and what can be done to them.                     |
| `sample.ts`  | Invented records. Nothing else imports it: delete it when you have your own.    |
| `<Part>.tsx` | The parts of the page, each with its own `.module.css`.                         |

To make one your own: make the types in `data.ts` yours, set the atoms at the top
of `state.ts` from your own source, and delete `sample.ts` and the README. TypeScript
then points at each place that still expects the old shape. It does not read the
stylesheets or the words on the page: each README says where those are.

## Five ideas to know

**An atom holds the records, and a selector says which are in view.** Set the atom
and the page follows. Nothing else has to be told.

```ts
setState(issuesAtom, await fetchIssues())
```

**`savedViews` is the headers and the filters under them.** A view is a name for a
set of filters. For a new filter, name its options in `facets`, and say in the
selector what each lets through:

```ts
const passes = passing<Issue>(get(dispatchViews.filters), {
	status: (issue, status) => issue.status === status,
})
```

A view can be more than its filters: read `views.view` in the selector, as
Dispatch does to show work that is done under `all`.

**`recordList` is what is being done in a list**: where the cursor is, what is open
and what is picked. `issueList.acted()` is the ids that a command is done to: those
that are picked, or else the one that is open, or else the cursor's. `FrameColumn of={list}` is the column of the one that is open.

**A command is everything about one thing that can be done.** Add one to `commands`
and it has its key and its place in the palette.

```tsx
{
	id: `archive`,
	label: `archive`,
	title: `archive the issue`,
	group: `issue`,
	keys: [`m`],
	run: () => archive(issueList.acted()),
}
```

- `hints` is which of them the bar names beside their keys, and `acts` is which a
  phone's bar has as icons, by `id`. One in `acts` needs an `icon`: your editor lists
  their names.
- `label` is a button's words, so it has two at most. With more, the page is not
  drawn, and the console says why. `title` has as many as it needs.
- These keys mean one thing everywhere, and a command that takes one has to say so
  with its `role`: `w a s d`, `h j k l` and the arrows move, `q e` turn the view, `z`
  undoes, `x` removes, `c` copies, `v` picks, and `` ` `` and `p` open the palette. The
  figures are for whatever a person pins to them. `/` finds, and Enter and Escape open
  and close. The rest are yours, but for those the template's own commands have.

**`deedLog` is what has been done, so that it can be taken back.** Name the atoms it
keeps, give it to the frame as `deeds`, and change them inside `done`, in a
transaction. `z` then undoes it, and the bar says what it was:

```ts
export const dispatchDeeds = deedLog({
	key: `dispatch`,
	group: `list`,
	of: [issuesAtom],
})

const archiveTransaction = transaction<(ids: readonly string[]) => void>({
	key: `archive`,
	do: (tools, ids) => {
		dispatchDeeds.done(tools, `${ids.length} archived`, () => {
			tools.set(issuesAtom, (issues) =>
				issues.filter((issue) => !ids.includes(issue.id)),
			)
		})
	},
})
```

What is changed anywhere else, as by your server, is not a person's to undo, and
undoing leaves it alone. Something half written is best kept in an atom of its own,
apart from whether the place to write it is open: then Escape loses nothing.

## Send changes home

The things that can be done change the atoms, and that is all they do. Each record
that is changed is a new object and the rest are the same ones, so what to send is
what was not there before. Begin once your records have been loaded:

```ts
import { subscribe } from "atom.io"

subscribe(issuesAtom, ({ oldValue = [], newValue }) => {
	const before = new Set(oldValue)
	for (const issue of newValue) if (!before.has(issue)) void save(issue)
})
```
