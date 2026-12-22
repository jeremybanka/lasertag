import type { Children } from "@atom.io/spa"
import { stage as spaStage } from "@atom.io/spa/storybook"
import type { StoryObj } from "@storybook/html-vite"

/**
 * A story that mounts one SPA view with SPA's own `stage`. The view stays
 * mounted while the toolbar changes the sky, so its colors fade.
 */
export function stage(view: () => Children): StoryObj {
	const staged = spaStage(view)
	return { render: (args, context) => staged(args, context) }
}
