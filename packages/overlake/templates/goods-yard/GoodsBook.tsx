import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { atom } from "atom.io"
import type { LedgerColumn } from "overlake/desk"
import {
	FormButton,
	FormChoice,
	FormField,
	FormNumber,
	FormRow,
	FrameColumn,
	LedgerTable,
	RecordSheet,
} from "overlake/desk"

import type { Good, Kind } from "./data.ts"
import { KINDS, LOW, moneyOf } from "./data.ts"
import { goodList, reviewsAtom, saveGood } from "./state.ts"

/** The goods, and beside them the one that is open, to change. */
export function GoodsBook(): SpaElement {
	return (
		<>
			<FrameColumn label="goods" weight={3}>
				<GoodsLedger />
			</FrameColumn>
			<FrameColumn
				of={goodList}
				weight={2}
				draw={(good) => <GoodSheet good={good} />}
			/>
		</>
	)
}

/** Every good: its kind, its price, how many are left and how many sold. */
function GoodsLedger(): SpaElement {
	const columns: LedgerColumn<Good>[] = [
		{
			name: `ref`,
			width: `5ch`,
			cell: (g) => g.id,
			tone: () => `soft`,
		},
		{ name: `name`, width: `minmax(0, 1fr)`, cell: (g) => g.name },
		{
			name: `kind`,
			width: `7ch`,
			wide: true,
			cell: (g) => g.kind,
			tone: () => `soft`,
		},
		{
			name: `price`,
			width: `9ch`,
			align: `end`,
			cell: (g) => moneyOf(g.price),
		},
		{
			name: `left`,
			width: `6ch`,
			align: `end`,
			cell: (g) => (g.stock === 0 ? `none` : String(g.stock)),
			tone: (g) =>
				g.stock === 0 ? `error` : g.stock < LOW ? `warn` : undefined,
		},
		{
			name: `sold`,
			width: `6ch`,
			align: `end`,
			wide: true,
			cell: (g) => String(g.sold),
			tone: () => `soft`,
		},
	]
	return <LedgerTable label="goods" list={goodList} columns={columns} />
}

/** A good being changed, before it is kept: one at a time. */
const goodDraftAtom = atom<Good | undefined>({
	key: `goodDraft`,
	default: undefined,
})

/**
 * A good, to change: its name, its price, how many are in stock and what
 * kind it is, in the desk's own form rows. Nothing is kept until it is
 * kept, and "put back" leaves it as it was.
 */
function GoodSheet(props: { good: Good }): SpaElement {
	const getKept = useGetter(goodDraftAtom)
	const setDraft = useSetter(goodDraftAtom)
	const getReviews = useGetter(reviewsAtom)
	// A draft of another good is left behind when this one is opened.
	const getDraft = (): Good | undefined =>
		getKept()?.id === props.good.id ? getKept() : undefined
	const draft = (): Good => getDraft() ?? props.good
	const change = (part: Partial<Good>): void => {
		setDraft({ ...draft(), ...part })
	}
	const rating = (): string => {
		const reviews = getReviews().filter(
			(review) => review.good === props.good.id && review.state === `accepted`,
		)
		if (reviews.length === 0) return `none yet`
		const mean =
			reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length
		return `${mean.toFixed(1)} of 5, from ${reviews.length}`
	}
	return (
		<RecordSheet
			title={draft().name}
			lead={`${props.good.kind}, ${props.good.id}`}
			facts={[
				[`sold`, `${props.good.sold} in 30 days`],
				[`rated`, rating()],
			]}
			parts={[
				{
					heading: `change it`,
					body: (
						<>
							<FormRow label="name">
								<FormField
									name={`good-name-${props.good.id}`}
									label="name"
									value={draft().name}
									onChange={(name) => {
										change({ name })
									}}
								/>
							</FormRow>
							<FormRow label="price">
								<FormNumber
									label="price"
									mark="€"
									min={0}
									step={0.5}
									value={draft().price / 100}
									onChange={(price) => {
										change({ price: Math.round(price * 100) })
									}}
								/>
							</FormRow>
							<FormRow
								label="in stock"
								remark={
									draft().stock === 0 ? `none: it shows as sold out` : undefined
								}
							>
								<FormNumber
									label="in stock"
									min={0}
									value={draft().stock}
									onChange={(stock) => {
										change({ stock: Math.round(stock) })
									}}
								/>
							</FormRow>
							<FormRow label="kind">
								<FormChoice
									label="kind"
									options={KINDS}
									value={draft().kind}
									onChange={(kind) => {
										change({ kind })
									}}
								/>
							</FormRow>
						</>
					),
				},
			]}
			acts={
				<>
					<FormButton
						variant="accent"
						disabled={getDraft() === undefined}
						onClick={() => {
							saveGood(draft())
							setDraft(undefined)
						}}
					>
						keep
					</FormButton>
					<FormButton
						disabled={getDraft() === undefined}
						onClick={() => {
							setDraft(undefined)
						}}
					>
						put back
					</FormButton>
				</>
			}
		/>
	)
}
