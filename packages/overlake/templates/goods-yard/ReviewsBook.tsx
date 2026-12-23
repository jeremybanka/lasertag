import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import type { LedgerColumn } from "overlake/desk"
import {
	FormButton,
	FrameColumn,
	LedgerTable,
	RecordSheet,
	SigilName,
	spokenDay,
	useRecords,
} from "overlake/desk"

import type { Review } from "./data.ts"
import {
	customerByIdSelector,
	goodByIdSelector,
	reviewList,
	setReviewState,
} from "./state.ts"
import { YardStars } from "./YardStars.tsx"

/** The reviews, and beside them the one that is open. */
export function ReviewsBook(): SpaElement {
	return (
		<>
			<FrameColumn label="reviews" weight={3}>
				<ReviewsLedger />
			</FrameColumn>
			<FrameColumn
				of={reviewList}
				weight={2}
				draw={(review) => <ReviewSheet review={review} />}
			/>
		</>
	)
}

/** Every review, newest first, with those waiting to be read in full ink. */
function ReviewsLedger(): SpaElement {
	const getGoods = useGetter(goodByIdSelector)
	const goodOf = (r: Review): string => getGoods().get(r.good)?.name ?? ``
	const columns: LedgerColumn<Review>[] = [
		{
			name: `day`,
			width: `9ch`,
			cell: (r) => spokenDay(r.at),
			tone: () => `soft`,
		},
		{ name: `stars`, width: `8ch`, cell: (r) => <YardStars count={r.stars} /> },
		{ name: `good`, width: `minmax(0, 1fr)`, cell: goodOf },
		{
			name: `said`,
			width: `minmax(0, 1.4fr)`,
			wide: true,
			cell: (r) => r.text,
			tone: () => `soft`,
		},
		{
			name: `state`,
			width: `9ch`,
			cell: (r) => r.state,
			tone: (r) => (r.state === `waiting` ? `strong` : `soft`),
		},
	]
	return <LedgerTable label="reviews" list={reviewList} columns={columns} />
}
/** A review, to read in full and let through or turn away. */
function ReviewSheet(props: { review: Review }): SpaElement {
	const getCustomers = useGetter(customerByIdSelector)
	const getGoods = useGetter(goodByIdSelector)
	const { isActed } = useRecords(reviewList)
	const key = (name: string): string | undefined =>
		isActed(props.review.id) ? name : undefined
	const good = (): string => getGoods().get(props.review.good)?.name ?? ``
	const by = (): string => getCustomers().get(props.review.customer)?.name ?? ``
	return (
		<RecordSheet
			title={good()}
			lead={props.review.text}
			facts={[
				[`stars`, <YardStars count={props.review.stars} />],
				[`by`, <SigilName name={by()} />],
				[`when`, spokenDay(props.review.at)],
				[`state`, props.review.state],
			]}
			acts={
				<>
					<FormButton
						variant="accent"
						hint={key(`f`)}
						disabled={props.review.state === `accepted`}
						onClick={() => {
							setReviewState([props.review.id], `accepted`)
						}}
					>
						let through
					</FormButton>
					<FormButton
						hint={key(`x`)}
						disabled={props.review.state === `rejected`}
						onClick={() => {
							setReviewState([props.review.id], `rejected`)
						}}
					>
						turn away
					</FormButton>
				</>
			}
		/>
	)
}
