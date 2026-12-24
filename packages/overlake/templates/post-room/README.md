# Post room

Letters, read quickly and emptied: a box split in two, the open letter, and who it
is from. Take it for whatever arrives and is dealt with one at a time: mail,
messages, support requests, things waiting for approval.

Start in [PostRoom.tsx](PostRoom.tsx). For how to copy it and what a project
needs, see [the templates' README](https://github.com/jeremybanka/lasertag/blob/main/packages/overlake/templates/README.md).

## Put your own data in

1. In `data.ts`, make `Letter` and `Writer` your own. `place` is where a letter has
   got to, and `important` is which half of the box it is in.
2. Set the two atoms, wherever your application starts:

   ```ts
   import { setState } from "atom.io"

   import { lettersAtom, writersAtom } from "./post-room/state.ts"

   setState(writersAtom, await fetchPeople())
   setState(lettersAtom, await fetchLetters())
   ```

   The newest letter is first: they are shown in the order they are in. A letter
   says who it is `from` by name, and the writer of that name is shown beside it. If
   there is none, only the name is.

3. Delete `sample.ts`, and the call to `openSample`.

When another letter comes, put it first:
`setState(lettersAtom, (letters) => [letter, ...letters])`.

## Change it

- **What a row shows:** `PostList.tsx`.
- **The views:** `postViews` in `state.ts`, and `viewOf`, which says which of them a
  letter is in.
- **Something else to do to a letter:** a function in `state.ts` beside `markDone`,
  which goes through `move` or `postDeeds.done`, so that it can be undone, and a command in
  `PostRoom.tsx`.
- **Sending:** `send` in `state.ts` marks the letter done and says so. Call your own
  API there. Undoing it brings the answer back to be written, and cannot call it back:
  hold it for a moment first, if you can.
- **Answers half written** are in `postDraftsAtom` until they are sent. To keep them
  between visits, save that atom.
- **No third column:** delete `PostPerson.tsx` and the last `FrameColumn`.
