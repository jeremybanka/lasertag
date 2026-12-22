/* cspell:ignore tabbables */
/**
 * `overlake/foundations`: the behavior under the components, as plain DOM
 * attachments. Nothing here imports `@atom.io/spa`, so implementations in
 * other frameworks can share it.
 *
 * Each attachment takes an element and options and returns `{ update,
 * dispose }`. Each comes in Metro's two versions, chosen by `surface`: the
 * `phone`, and the `desk` re-derived for a mouse, a keyboard and a trackpad.
 * `docs/foundations-from-radix.md` says why each is shaped as it is.
 */
export type { Binding, Surface } from "./surface.ts"

export type { Command, CommandRole, Hotbar } from "./commands.ts"
export {
	asksToPin,
	checkCommands,
	commandFor,
	commandKeys,
	EMPTY_HOTBAR,
	findCommands,
	freeSlot,
	HOTBAR_KEYS,
	hotbarOf,
	keyShortcut,
	keyShown,
	keysLeft,
	opensPalette,
	pin,
	readHotbar,
	ROLE_KEYS,
	runCommand,
	slotFor,
	slotKey,
	titleOf,
	unpin,
	whyOff,
} from "./commands.ts"
export type { ContainOptions, KeepKeysOptions } from "./focus.ts"
export {
	contain,
	focusFirst,
	keepKeys,
	returnFocus,
	tabbables,
} from "./focus.ts"
export type { FormValueOptions } from "./form-value.ts"
export { formValue } from "./form-value.ts"
export type { Answer, Direction, KeyPress } from "./keys.ts"
export {
	answer,
	DESK_ANSWERS,
	DESK_DIRECTIONS,
	DESK_TURNS,
	direction,
	edge,
	isComposing,
	isModifier,
	isTyping,
	keyOf,
	lookup,
	PHONE_DIRECTIONS,
	PHONE_TURNS,
	sideways,
	turn,
} from "./keys.ts"
export type { DismissReason, LayerOptions } from "./layers.ts"
export { isolate, layer, lockScroll } from "./layers.ts"
export type {
	DeskInput,
	Input,
	InputBinding,
	InputOptions,
	PhoneInput,
} from "./modality.ts"
export { DESK_MOTION, pointerInput, trackInput } from "./modality.ts"
export type { PresenceOptions } from "./presence.ts"
export { prefersReducedMotion, presence, settled } from "./presence.ts"
export type {
	DragMove,
	DragOptions,
	DragRelease,
	Glide,
	HoldCause,
	HoldOptions,
} from "./press.ts"
export {
	DESK_KEYS_REST,
	DESK_REST,
	DESK_SLOP,
	drag,
	FLICK,
	GLIDE,
	glideAt,
	glideProgress,
	glideTo,
	hold,
	PHONE_HOLD,
	PHONE_SLOP,
} from "./press.ts"
export type { RovingCause, RovingOptions } from "./roving.ts"
export { roving } from "./roving.ts"
export type { Typeahead } from "./typeahead.ts"
export {
	DESK_JUMP_KEY,
	narrow,
	TYPEAHEAD_RESET,
	TYPEAHEAD_START,
	typeahead,
} from "./typeahead.ts"
export type { WheelReading, WheelTuning } from "./wheel.ts"
export {
	DESK_WHEEL,
	PHONE_WHEEL,
	WheelReader,
	wheelTravel,
	wheelTuning,
} from "./wheel.ts"
