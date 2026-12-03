import type { Meta } from "@storybook/react-vite"

import { Badges, Expanders, People } from "./Lists.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Lists" }
export default meta

export const LongLists = stage(People)
export const ExpanderViews = stage(Expanders)
export const Marks = stage(Badges)
