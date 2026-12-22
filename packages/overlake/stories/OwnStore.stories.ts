import type { Meta } from "@storybook/html-vite"

import { OwnControls, OwnDesk } from "./OwnStore.demo.tsx"
import { stage } from "./SpaStage.ts"

// For the tests, which open it by its address; there is nothing here to see.
const meta: Meta = { title: "Own store", tags: ["!dev"] }
export default meta

export const Desk = stage(OwnDesk)
export const Controls = stage(OwnControls)
