import type { Children, RootOptions } from "@atom.io/spa"
import { floatingCapability } from "@atom.io/spa/floating"
import { stage as spaStage } from "@atom.io/spa/storybook"
import type { StoryObj } from "@storybook/html-vite"

// Floating UI places anything that hangs off another element.
const ROOT: RootOptions = { capabilities: [floatingCapability()] }

/**
 * A story that mounts one SPA view with SPA's own `stage`. The view stays
 * mounted while the toolbar changes the sky, so its colors fade.
 */
export function stage(view: () => Children): StoryObj {
	const staged = spaStage(view, ROOT)
	return { render: (args, context) => staged(args, context) }
}
