import type { Meta } from "@storybook/html-vite"

import {
	ContextMenuDemo,
	LoadingTextDemo,
	MessageBoxDemo,
	Progress,
	StatusBarDemo,
	ToastDemo,
} from "./Feedback.demo.tsx"
import { LoadersDemo, ReconnectDemo } from "./Loaders.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Feedback" }
export default meta

export const ProgressBars = stage(Progress)
export const Loaders = stage(LoadersDemo)
export const Connection = stage(ReconnectDemo)
export const LoadingTexts = stage(LoadingTextDemo)
export const StatusBars = stage(StatusBarDemo)
export const MessageBoxes = stage(MessageBoxDemo)
export const Toasts = stage(ToastDemo)
export const ContextMenus = stage(ContextMenuDemo)
