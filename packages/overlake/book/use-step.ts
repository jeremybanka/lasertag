import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { stepAtoms } from "./plate-state.ts"

/** A plate's own count, from nothing, for as long as it is on the page. */
export function useStep(): [() => number, (to: number) => void] {
	const id = useId()
	const getStep = useGetter(stepAtoms, id)
	const setStep = useSetter(stepAtoms, id)
	const dispose = useDisposal()
	onCleanup(() => {
		dispose(stepAtoms, id)
	})
	return [
		getStep,
		(to) => {
			setStep(to)
		},
	]
}
