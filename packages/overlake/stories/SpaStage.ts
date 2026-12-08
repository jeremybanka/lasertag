import type { Children, RootOptions } from "@atom.io/spa"
import { floatingCapability } from "@atom.io/spa/floating"
import { stage as spaStage } from "@atom.io/spa/storybook"
import type { StoryObj } from "@storybook/html-vite"

import { onLightPage } from "./art.ts"

// Floating UI places anything that hangs off another element.
const ROOT: RootOptions = { capabilities: [floatingCapability()] }

/**
 * A story that mounts one SPA view with SPA's own `stage`. The view is
 * mounted afresh when the page turns light or dark, so a demo that picks
 * artwork to suit the page picks again: each has a stage of its own, and the
 * one it replaces is disposed once its host leaves the page. Moving between
 * skies of the same lightness keeps the view, so the colors fade.
 */
export function stage(view: () => Children): StoryObj {
	const stages = new Map<string, ReturnType<typeof spaStage>>()
	return {
		render: (args, context) => {
			const palette = onLightPage() ? `light` : `dark`
			let staged = stages.get(palette)
			if (staged === undefined) {
				staged = spaStage(view, ROOT)
				stages.set(palette, staged)
			}
			return staged(args, context)
		},
	}
}
