import type { Meta } from "@storybook/react-vite"

import { Charts, Tables } from "./Data.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Data" }
export default meta

export const DataTables = stage(Tables)
export const DataCharts = stage(Charts)
