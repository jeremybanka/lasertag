import type { Meta } from "@storybook/html-vite"

import { Badges, Expanders, NewName, People, Selection } from "./Lists.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Lists" }
export default meta

export const LongLists = stage(People)
export const ExpanderViews = stage(Expanders)
export const Marks = stage(Badges)
export const SigilWithAlias = stage(NewName)
export const Multiselect = stage(Selection)
