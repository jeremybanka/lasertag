/** The images that were pressed, and the one that is in hand. */
import { atom, getState, selector, setState } from "atom.io"

import type { Drive, Pressing, PressState } from "../model/protocol.ts"
import { BURNING } from "../model/protocol.ts"
import { ask, attempt, burn, pressAtom } from "./link.ts"

const pressingIdAtom = atom<string | undefined>({
	key: `pressingId`,
	default: undefined,
})
/** The one in hand, or else the newest. */
export const pressingSelector = selector<Pressing | undefined>({
	key: `pressing`,
	get: ({ get }) => {
		const { pressings = [] } = (get(pressAtom) as PressState | undefined) ?? {}
		const id = get(pressingIdAtom)
		return (
			pressings.find((each) => each.id === id) ??
			pressings.toSorted((a, b) => b.made - a.made)[0]
		)
	},
})

/** Whether a drive has a burn that is not over. */
function isBusy(drive: Drive, press: PressState): boolean {
	return press.burns.some(
		(each) => each.drive === drive.id && BURNING.includes(each.state),
	)
}

/**
 * Why a drive cannot be given a burn, if it cannot. One with no blank disc in
 * it can: the burn waits there, and says what it waits for.
 */
export function whyNotHere(
	drive: Drive,
	press: PressState,
): string | undefined {
	if (!drive.online) return `it is away`
	if (isBusy(drive, press)) return `it is busy`
	return undefined
}

/** The drives that would burn the image in hand now. */
export function openDrives(): Drive[] {
	const press = getState(pressAtom) as PressState | undefined
	const pressing = getState(pressingSelector)
	if (press === undefined || pressing === undefined) return []
	return press.drives.filter((drive) => whyNotHere(drive, press) === undefined)
}

export function burnIn(drive: string): void {
	const pressing = getState(pressingSelector)
	if (pressing?.state === `ready`) burn(pressing.id, drive)
}

export function cancelBurn(id: string): void {
	attempt(ask(`/api/burns/${id}`, `DELETE`))
}

export function download({ id }: Pressing): void {
	location.assign(`/api/pressings/${id}/image`)
}

export function holdPressing(id: string): void {
	setState(pressingIdAtom, id)
}
