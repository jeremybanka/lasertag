/**
 * The one part of foundations that knows about `@atom.io/spa`: a capability
 * that holds a removed element until its CSS exit has played.
 *
 * This belongs in SPA, and lives here until SPA has it. SPA keeps a removed
 * node only while a presence coordinator runs on the root, and today only
 * `motionCapability` brings one, so this works only on a root that installs
 * Motion as well:
 *
 * ```ts
 * render(App, host, { capabilities: [motionCapability(), exitCapability()] })
 * ```
 *
 * Elsewhere the element is removed at once, as it would be without it.
 *
 * ```tsx
 * {getToasts().map((toast) => <li key={toast.id} exit:state="closed" />)}
 * ```
 *
 * When SPA removes the element, it is given `data-state="closed"` (or
 * whatever `exit:state` says), and SPA keeps it until `settled` resolves.
 * Brought back before then, it gets its old `data-state` again.
 */
import type {
	Capability,
	CapabilityBinding,
	CapabilityTarget,
} from "@atom.io/spa"

import { settled } from "./presence.ts"

export interface ExitAttributes<Kind extends string = `dom`> {
	/** The `data-state` to leave with, or `true` for `closed`. */
	[`exit:state`]?: Kind extends `dom` ? boolean | string : never
}

// eslint-disable-next-line quotes -- TypeScript module augmentation requires a string literal.
declare module "@atom.io/spa/jsx-runtime" {
	// oxlint-disable-next-line typescript/no-empty-interface -- Declaration merging supplies the exit attribute.
	interface CapabilityAttributes<
		Kind extends string,
	> extends ExitAttributes<Kind> {}
}

function attach(target: CapabilityTarget): CapabilityBinding {
	const element =
		target.kind === `dom` && target.node instanceof Element ? target.node : null
	let before: string | null = null
	return {
		update() {},
		exit(props) {
			const state = props[`state`]
			if (element === null || (state !== true && typeof state !== `string`)) {
				return undefined
			}
			before = element.getAttribute(`data-state`)
			element.setAttribute(`data-state`, state === true ? `closed` : state)
			return { finished: settled(element), cancel() {} }
		},
		resume() {
			if (element === null) return
			if (before === null) element.removeAttribute(`data-state`)
			else element.setAttribute(`data-state`, before)
		},
		dispose() {},
	}
}

/** Hold removed elements through their CSS exits. See above for the catch. */
export function exitCapability(): Capability {
	return { namespace: `exit`, attach }
}
