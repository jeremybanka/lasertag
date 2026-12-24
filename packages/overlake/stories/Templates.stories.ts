import type { Meta } from "@storybook/html-vite"

import { stage } from "./SpaStage.ts"
import {
	DispatchBoard,
	DispatchList,
	GoodsYardGoods,
	GoodsYardOrders,
	PostRoomOpen,
	RidershipMonth,
	RidershipSlowly,
	SignalBoxLive,
	SignalBoxPaused,
} from "./Templates.demo.tsx"

const meta: Meta = { title: "Templates" }
export default meta

export const SignalBox = stage(SignalBoxLive)
export const SignalBoxStill = stage(SignalBoxPaused)
export const Dispatch = stage(DispatchList)
export const DispatchAsBoard = stage(DispatchBoard)
export const GoodsYard = stage(GoodsYardOrders)
export const GoodsYardStock = stage(GoodsYardGoods)
export const Ridership = stage(RidershipMonth)
export const RidershipSlow = stage(RidershipSlowly)
export const PostRoom = stage(PostRoomOpen)
