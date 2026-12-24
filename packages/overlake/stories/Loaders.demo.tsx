import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"
import { atom } from "atom.io"

import { LoadingBand } from "../src/LoadingBand.tsx"
import { LoadingMark } from "../src/LoadingMark.tsx"
import { PageGround } from "../src/PageGround.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { ProgressBar } from "../src/ProgressBar.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { ReconnectMark } from "../src/ReconnectMark.tsx"
import { TextBlock } from "../src/TextBlock.tsx"

const loadingAtom = atom<boolean>({ key: `loading`, default: true })

/** Every loader there is, all at once, loading and at rest. */
export function LoadersDemo(): SpaElement {
	const isLoading = useGetter(loadingAtom)
	const setLoading = useSetter(loadingAtom)
	return (
		<>
			<LoadingBand label="loading letters" loading={isLoading()} />
			<demo-page>
				<PageGround />
				<PageHeader application="Feedback" title="loaders" />
				<PushButton
					onClick={() => {
						setLoading((was) => !was)
					}}
				>
					{isLoading() ? `stop` : `refresh`}
				</PushButton>
				<TextBlock variant="subtle">Beside whatever is on its way</TextBlock>
				<TextBlock>
					<LoadingMark label="loading letters" loading={isLoading()} />{" "}
					{isLoading() ? `loading` : `4 letters`}
				</TextBlock>
				<TextBlock variant="subtle">In several sizes</TextBlock>
				<demo-row>
					{[`1.25rem`, `2.5rem`, `4.5rem`].map((width) => (
						<LoadingMark
							key={width}
							label="loading letters"
							loading={isLoading()}
							width={width}
						/>
					))}
				</demo-row>
				<TextBlock variant="subtle">Across a panel</TextBlock>
				<ProgressBar label="loading letters" idle={!isLoading()} />
			</demo-page>
		</>
	)
}

type Line = { connected: boolean; retryAt?: number | undefined }
const lineAtom = atom<Line>({ key: `line`, default: { connected: true } })

/** It waits twice as long after each try, and the fourth try works. */
export function ReconnectDemo(): SpaElement {
	const getLine = useGetter(lineAtom)
	const setLine = useSetter(lineAtom)
	let timer: ReturnType<typeof setTimeout> | undefined
	const attempt = (tries: number): void => {
		setLine({ connected: false })
		timer = setTimeout(() => {
			if (tries === 3) {
				setLine({ connected: true })
				return
			}
			const wait = 1000 * 2 ** tries
			setLine({ connected: false, retryAt: Date.now() + wait })
			timer = setTimeout(() => {
				attempt(tries + 1)
			}, wait)
		}, 1400)
	}
	onCleanup(() => {
		clearTimeout(timer)
	})
	const said = (): string => {
		const { connected, retryAt } = getLine()
		if (connected) return `connected`
		return retryAt === undefined ? `trying again` : `no connection`
	}
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Feedback" title="connection" />
			<demo-row>
				<ReconnectMark
					connected={getLine().connected}
					retryAt={getLine().retryAt}
					width="2.5rem"
				/>
				<TextBlock>{said()}</TextBlock>
			</demo-row>
			<PushButton
				onClick={() => {
					clearTimeout(timer)
					if (getLine().connected) attempt(0)
					else setLine({ connected: true })
				}}
			>
				{getLine().connected ? `disconnect` : `reconnect`}
			</PushButton>
		</demo-page>
	)
}
