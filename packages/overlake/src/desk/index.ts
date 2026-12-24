/**
 * overlake for a desk: a mouse, a keyboard and a trackpad.
 *
 * There are two ways to set one out. `DeskFrame` is one application, from a
 * phone to a wall, whose columns are drawn its own way: the templates are made
 * with it. `DeskWorld` is several places side by side, of lists it draws
 * itself, from what `desk` and `deskList` are told of the records.
 *
 * `FormSheet` is a page of controls and lists for the same surface.
 * `HintPlate` and `KeyFan` teach the keys of anything else, such as a canvas.
 */

// One application: its frame, and what is in it
export { DeskFrame } from "./DeskFrame.tsx"
export { FrameColumn } from "./FrameColumn.tsx"
export type { LedgerColumn } from "./LedgerTable.tsx"
export { LedgerTable } from "./LedgerTable.tsx"
export type { RecordFact, RecordPart } from "./RecordSheet.tsx"
export { RecordSheet } from "./RecordSheet.tsx"
export { FilterLine } from "./FilterLine.tsx"
export { SigilName } from "./SigilName.tsx"

// Its state: what is in view, and what is being done there
export type { Facet, Facets, Filters, SavedViews } from "./saved-views.ts"
export { passing, savedViews } from "./saved-views.ts"
export type { DeedLog } from "./deed-log.ts"
export { deedLog } from "./deed-log.ts"
export type { FindLine } from "./find-line.ts"
export { finder, findLine } from "./find-line.ts"
export type { Cursor, RecordList } from "./record-list.ts"
export { drawRows, recordList, useRecords, useRow } from "./record-list.ts"
export { useRowEvents } from "./row-events.ts"

// What it can do, and how it is said
export type { BarAsk, BarChoice, BarCommand, BarHint } from "./command-keys.ts"
export { moving, turning, useFigures } from "./command-keys.ts"
export { spokenAgo, spokenCount, spokenDay } from "./say.ts"

// Several places

export { DeskWorld } from "./DeskWorld.tsx"
export type { Desk, DeskPlace, Said } from "./desk.ts"
export { desk } from "./desk.ts"
export type { DeskStore } from "./desk-store.ts"
export type { DeskLine, DeskList, RowCommand } from "./desk-list.ts"
export { deskList, duplicate, mark, remove } from "./desk-list.ts"

// A page of controls
export type { SheetColumn, SheetKey } from "./FormSheet.tsx"
export { FormSheet } from "./FormSheet.tsx"
export { FormColumn } from "./FormColumn.tsx"
export { FormRow } from "./FormRow.tsx"
export { FormPair } from "./FormPair.tsx"
export { FormButton } from "./FormButton.tsx"
export { FormCheck } from "./FormCheck.tsx"
export { FormChoice } from "./FormChoice.tsx"
export { FormDate } from "./FormDate.tsx"
export { FormField } from "./FormField.tsx"
export { FormNumber } from "./FormNumber.tsx"
export { FormPicker } from "./FormPicker.tsx"
export { FormSlider } from "./FormSlider.tsx"
export { FormSwitch } from "./FormSwitch.tsx"

// To install in a store of the application's own
export { deskStates } from "../state/desk.ts"

// Parts of a list
export { DeskFold } from "./DeskFold.tsx"
export type { DeskAnswer } from "./DeskMessage.tsx"
export { DeskMessage } from "./DeskMessage.tsx"
export type { JumpGroup, JumpRow } from "./JumpList.tsx"
export { JumpList } from "./JumpList.tsx"

// Keys, taught
export type { HintLayout, HintPlates, HintRoom } from "./hint-placement.ts"
export { HINT_PLATE, placeHints, squeezeHints } from "./hint-placement.ts"
export { HintPlate } from "./HintPlate.tsx"
export { KeyFan } from "./KeyFan.tsx"
