import type { Meta } from "@storybook/react-vite"

import { Buttons, Choices, Inputs } from "./Controls.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Controls" }
export default meta

export const ButtonSet = stage(Buttons)
export const TextEntry = stage(Inputs)
export const ChoiceSet = stage(Choices)
