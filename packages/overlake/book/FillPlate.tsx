import type { SpaElement } from "@atom.io/spa"

import { ProgressBar } from "../src/ProgressBar.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import css from "./FillPlate.module.css"
import { useStep } from "./use-step.ts"

const FIGURES = [
	{ name: `journeys`, value: `48,210` },
	{ name: `on time`, value: `91%` },
	{ name: `refunds`, value: `316` },
]

/** Three figures on their way: into a page that is there, if it is `structured`. */
export function FillPlate(props: { structured: boolean }): SpaElement {
	const [getHere, setHere] = useStep()
	const isHere = () => getHere() === 1
	return (
		<fill-plate class={css.class}>
			<fill-page>
				{props.structured || isHere() ? (
					<dl>
						{FIGURES.map(({ name, value }) => (
							<div key={name}>
								<dt>{name}</dt>
								<dd>{isHere() ? value : `–`}</dd>
							</div>
						))}
					</dl>
				) : (
					<ProgressBar label="Loading" />
				)}
			</fill-page>
			<ButtonLine>
				<PushButton
					onClick={() => {
						setHere(isHere() ? 0 : 1)
					}}
				>
					{isHere() ? `start over` : `show figures`}
				</PushButton>
			</ButtonLine>
		</fill-plate>
	)
}
