import type { Meta } from "@storybook/html-vite"

import { ClockBoard, PictureBoard } from "./cast/CastBoard.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Experiments/Color Cast" }
export default meta

export const ColorclockInEveryAtmosphere = stage(ClockBoard)
export const PeopleInEveryAtmosphere = stage(PictureBoard)
