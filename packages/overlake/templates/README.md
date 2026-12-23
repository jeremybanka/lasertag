# Templates

Five applications built with overlake, to copy and make your own. See them
running under Templates in Storybook.

| Template                           | Take it for                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| [Dispatch](dispatch/README.md)     | Records with a state, an owner and a priority. The plainest, and a good first. |
| [Post room](post-room/README.md)   | Things that arrive and are dealt with one at a time, with undo.                |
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
of `state.ts` from your own source, and delete `sample.ts`. TypeScript then points
at each place that still expects the old shape.

## Four ideas to know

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

**`recordList` is what is being done in a list**: where the cursor is, what is open
and what is picked. `FrameColumn of={list}` is the column of the one that is open.

**A command is everything about one thing that can be done.** Add one to `commands`
and it has its key, its place in the palette and, if you name it in `hints` or
`acts`, its button on the bar.

```tsx
{
	id: `archive`,
	label: `archive`, // two words at most
	title: `archive the issue`,
	group: `issue`,
	keys: [`m`],
	run: () => archive(issueList.acted()),
}
```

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
