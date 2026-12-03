import type { Meta } from "@storybook/react-vite"

import {
	AppBarDemo,
	FeatheredTurnstileDemo,
	PanoramaDemo,
	PivotDemo,
	TurnstileDemo,
} from "./Navigation.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Navigation" }
export default meta

export const Turnstile = stage(TurnstileDemo)
export const FeatheredTurnstile = stage(FeatheredTurnstileDemo)
export const Pivot = stage(PivotDemo)
export const Panorama = stage(PanoramaDemo)
export const ApplicationBar = stage(AppBarDemo)
