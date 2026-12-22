/**
 * overlake for a desk: a mouse, a keyboard and a trackpad.
 *
 * `desk` and `deskList` are told of an application's own records, and
 * `DeskWorld` shows them. `FormSheet` is a page of controls and lists for the
 * same surface. `HintPlate` and `KeyFan` teach the keys of anything else, such
 * as a canvas.
 */

export { DeskWorld } from "./DeskWorld.tsx"
export type { Desk, DeskPlace, Said } from "./desk.ts"
export { desk } from "./desk.ts"
export type { DeskStore } from "./desk-store.ts"
export type { DeskLine, DeskList, RowCommand } from "./desk-list.ts"
export { deskList, duplicate, mark, remove } from "./desk-list.ts"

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

export { deskStates } from "../state/desk.ts"

export { DeskFold } from "./DeskFold.tsx"
export type { DeskAnswer } from "./DeskMessage.tsx"
export { DeskMessage } from "./DeskMessage.tsx"
export type { JumpGroup, JumpRow } from "./JumpList.tsx"
export { JumpList } from "./JumpList.tsx"

export type { HintLayout, HintPlates, HintRoom } from "./hint-placement.ts"
export { HINT_PLATE, placeHints, squeezeHints } from "./hint-placement.ts"
export { HintPlate } from "./HintPlate.tsx"
export { KeyFan } from "./KeyFan.tsx"
