import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onMount,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { LoadingMark } from "./LoadingMark.tsx"
import { ProgressBar } from "./ProgressBar.tsx"
import { REVEAL_MS, statusBarAtoms, trayTime } from "./state/status-bar.ts"
import type { ClockFace, ClockTime } from "./state/time-picker.ts"
import { fromClock, localClockFace, toClock } from "./state/time-picker.ts"
import { NoiseGrain } from "./NoiseGrain.tsx"
import css from "./StatusBar.module.css"

/** What the status bar's progress indicator shows. */
export type StatusProgress = {
	/** Said in small type at the bar's left, where the indicators would be. */
	text?: string
	/** A share of 100; without one a small mark turns beside the text. */
	value?: number
}

const ARCS = [
	`M8.46 14.46A5 5 0 0 1 15.54 14.46`,
	`M5.64 11.64A9 9 0 0 1 18.36 11.64`,
	`M2.81 8.81A13 13 0 0 1 21.19 8.81`,
]

/**
 * The status bar: a 32-pixel strip across the top of the page with the clock at
 * its right. The rest of the indicators (signal, network, Wi-Fi and battery)
 * stay out of sight until the bar is tapped, then slide in for eight seconds;
 * `pinned` keeps them out.
 *
 * With `progress` it is also a progress indicator: a line of text on the left
 * with a small mark turning beside it, or a thin bar along the top.
 *
 * Without a `time` it keeps the local time itself, on the locale's `clock`.
 */
export function StatusBar(
	props: ForwardableProps<{
		time?: string
		clock?: ClockFace
		signal?: number
		network?: string
		wifi?: number
		battery?: number
		charging?: boolean
		progress?: StatusProgress
		pinned?: boolean
	}>,
): SpaElement {
	const id = useId()
	const getBar = useGetter(statusBarAtoms, id)
	const setBar = useSetter(statusBarAtoms, id)
	const dispose = useDisposal()

	const nowOnClock = (): ClockTime => {
		const date = new Date()
		return { hour: date.getHours(), minute: date.getMinutes() }
	}
	let tick: ReturnType<typeof setTimeout> | undefined
	let hide: ReturnType<typeof setTimeout> | undefined
	const keepTime = (): void => {
		setBar((bar) => ({ ...bar, now: nowOnClock() }))
		const second = new Date().getSeconds()
		tick = setTimeout(keepTime, (60 - second) * 1000)
	}
	onMount(() => {
		if (props.time === undefined) keepTime()
	})
	onCleanup(() => {
		clearTimeout(tick)
		clearTimeout(hide)
		dispose(statusBarAtoms, id)
	})

	const time = (): ClockTime | undefined =>
		props.time === undefined
			? (getBar().now ?? undefined)
			: fromClock(props.time)
	const face = (): ClockFace => props.clock ?? localClockFace()
	const shownTime = (): string => {
		const now = time()
		return now === undefined ? `` : trayTime(now, face())
	}
	const machineTime = (): string => {
		const now = time()
		return now === undefined ? `` : toClock(now)
	}
	const out = (): boolean => getBar().revealed || props.pinned === true
	/** A tap brings the indicators out for a while, and so does the focus. */
	const reveal = (): void => {
		clearTimeout(hide)
		setBar((bar) => ({ ...bar, revealed: true }))
		hide = setTimeout(() => {
			setBar((bar) => ({ ...bar, revealed: false }))
		}, REVEAL_MS)
	}
	const battery = (): number => Math.min(Math.max(props.battery ?? 0, 0), 100)

	return (
		<status-bar
			class={css.class}
			data-revealed={out() ? `` : undefined}
			tabIndex={props.pinned ? undefined : 0}
			onClick={reveal}
			onFocus={reveal}
		>
			<tray-ground>
				<NoiseGrain />
			</tray-ground>
			{props.progress?.value !== undefined ? (
				<tray-progress>
					<ProgressBar
						label={props.progress.text ?? `Working`}
						value={props.progress.value}
					/>
				</tray-progress>
			) : null}
			<tray-start>
				{props.signal === undefined ? null : (
					<svg
						viewBox="0 0 24 18"
						role="img"
						aria-label={`Signal: ${props.signal} of 5 bars`}
					>
						{[0, 1, 2, 3, 4].map((bar) => (
							<rect
								key={bar}
								x={bar * 5}
								y={14 - bar * 3}
								width="3"
								height={4 + bar * 3}
								data-off={bar < (props.signal ?? 0) ? undefined : ``}
							/>
						))}
					</svg>
				)}
				{props.network === undefined ? null : (
					<abbr title="Data network">{props.network}</abbr>
				)}
				{props.wifi === undefined ? null : (
					<svg
						viewBox="0 0 24 18"
						role="img"
						aria-label={`Wi-Fi: ${props.wifi} of 3 bars`}
					>
						<circle cx="12" cy="16.5" r="1.75" />
						{ARCS.map((arc, index) => (
							<path
								key={index}
								d={arc}
								data-off={index < (props.wifi ?? 0) ? undefined : ``}
							/>
						))}
					</svg>
				)}
			</tray-start>
			{props.progress === undefined ? null : (
				<small>
					{props.progress.value === undefined ? (
						<>
							<LoadingMark
								label={props.progress.text ?? `Working`}
								loading
							/>{" "}
						</>
					) : null}
					{props.progress.text}
				</small>
			)}
			<tray-end>
				{props.battery === undefined ? null : (
					<svg
						viewBox="0 0 34 14"
						role="img"
						aria-label={`Battery: ${battery()}%${props.charging ? `, charging` : ``}`}
					>
						{props.charging ? (
							<path d="M6 0L1 8h3.5L3 14l6-8.5H5.5L7 0z" />
						) : null}
						<rect x="12" y="1" width="19" height="12" data-case="" />
						<rect x="31" y="4.5" width="3" height="5" />
						<rect x="14" y="3" width={(15 * battery()) / 100} height="8" />
					</svg>
				)}
				<time dateTime={machineTime()}>{shownTime()}</time>
			</tray-end>
		</status-bar>
	)
}
