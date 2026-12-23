import type { SpaElement } from "@atom.io/spa"

import { LoadingText } from "../src/LoadingText.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import css from "./FillPlate.module.css"
import { useStep } from "./use-step.ts"

type Day = { journeys: string; onTime: string; refunds: string; note: string }
const DAY: Day = {
	journeys: `48,210`,
	onTime: `91.4%`,
	refunds: `316`,
	note: `A quiet day. The lifts at Harbour East were out of order until noon, and most of the refunds are from there.`,
}
/** The fallback: a day like any other, with nothing true in it. */
const BLANK: Day = {
	journeys: `0`,
	onTime: `0.0%`,
	refunds: `0`,
	note: `Words of about the length that is expected, and it is only their length that is ever seen, as a bar for each line.`,
}

/** A day's figures on their way, with their places `held` or not. */
export function FillPlate(props: { held: boolean }): SpaElement {
	const [getHere, setHere] = useStep()
	const loading = () => getHere() === 0
	const day = () => (loading() ? BLANK : DAY)
	const figures = () => [
		{ name: `journeys`, value: day().journeys },
		{ name: `on time`, value: day().onTime },
		{ name: `refunds`, value: day().refunds },
	]
	const drawn = () => props.held || !loading()
	return (
		<fill-plate class={css.class}>
			<dl>
				{figures().map(({ name, value }) => (
					<div key={name}>
						<dt>{name}</dt>
						{drawn() ? (
							<dd>
								<LoadingText loading={loading()}>{value}</LoadingText>
							</dd>
						) : null}
					</div>
				))}
			</dl>
			{drawn() ? (
				<p>
					<LoadingText loading={loading()} look="bars">
						{day().note}
					</LoadingText>
				</p>
			) : null}
			<ButtonLine>
				<PushButton
					onClick={() => {
						setHere(loading() ? 1 : 0)
					}}
				>
					{loading() ? `load it` : `start over`}
				</PushButton>
			</ButtonLine>
		</fill-plate>
	)
}
