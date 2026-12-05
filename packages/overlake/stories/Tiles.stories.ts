import type { Meta } from "@storybook/react-vite"

import { stage } from "./SpaStage.ts"
import { StartScreen, TileSizes } from "./Tiles.demo.tsx"

const meta: Meta = { title: "Tiles" }
export default meta

export const Start = stage(StartScreen)
export const Sizes = stage(TileSizes)
