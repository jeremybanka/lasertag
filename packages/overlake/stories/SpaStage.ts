import type { Children, RootOptions } from "@atom.io/spa"
import { floatingCapability } from "@atom.io/spa/floating"
import { stage as spaStage } from "@atom.io/spa/storybook"
import type { StoryObj } from "@storybook/html-vite"

// Floating UI places anything that hangs off another element.
const ROOT: RootOptions = { capabilities: [floatingCapability()] }

/**
 * A story that mounts one SPA view with SPA's own `stage`. The view is
 * mounted afresh when the palette changes, so a demo that picks artwork to
 * suit the palette picks again: each palette has a stage of its own, and the
 * one it replaces is disposed once its host leaves the page.
 */
export function stage(view: () => Children): StoryObj {
	const stages = new Map<string, ReturnType<typeof spaStage>>()
	return {
		render: (args, context) => {
			const palette = String(context.globals[`palette`])
			let staged = stages.get(palette)
			if (staged === undefined) {
				staged = spaStage(view, ROOT)
				stages.set(palette, staged)
			}
			return staged(args, context)
		},
	}
}
