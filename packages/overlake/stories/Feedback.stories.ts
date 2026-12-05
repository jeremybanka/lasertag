import type { Meta } from "@storybook/react-vite"

import {
	ContextMenuDemo,
	MessageBoxDemo,
	Progress,
	StatusBarDemo,
	ToastDemo,
} from "./Feedback.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Feedback" }
export default meta

export const ProgressBars = stage(Progress)
export const StatusBars = stage(StatusBarDemo)
export const MessageBoxes = stage(MessageBoxDemo)
export const Toasts = stage(ToastDemo)
export const ContextMenus = stage(ContextMenuDemo)
