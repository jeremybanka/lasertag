import type { Meta } from "@storybook/html-vite"

import { Bench, Continuum, Family } from "./DiscWorkbench.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Experiments/Disc Workbench" }
export default meta

export const Workbench = stage(Bench)
export const OneContinuum = stage(Continuum)
export const EverySize = stage(Family)
