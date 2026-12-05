import type { Meta } from "@storybook/react-vite"

import {
	AppBarDemo,
	FeatheredTurnstileDemo,
	LockedPivotDemo,
	PanoramaDemo,
	PivotDemo,
	TransitionsDemo,
	TurnstileDemo,
} from "./Navigation.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Navigation" }
export default meta

export const Turnstile = stage(TurnstileDemo)
export const FeatheredTurnstile = stage(FeatheredTurnstileDemo)
export const PageTransitions = stage(TransitionsDemo)
export const Pivot = stage(PivotDemo)
export const LockablePivot = stage(LockedPivotDemo)
export const Panorama = stage(PanoramaDemo)
export const ApplicationBar = stage(AppBarDemo)
