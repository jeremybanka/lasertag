import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"
import type {} from "@atom.io/spa/floating"
import { flip, offset, shift } from "@floating-ui/dom"
import { atomFamily } from "atom.io"

import type { CalendarDate } from "../dates.ts"
import {
	addDays,
	addMonths,
	clampDay,
	fromIso,
	isoWeek,
	MONTH_NAMES,
	monthWeeks,
	sameDay,
	todayDate,
	toIso,
	WEEKDAY_NAMES,
	weekdayOf,
} from "../dates.ts"
import { DESK_WHEEL, WheelReader, wheelTravel } from "../foundations/index.ts"
import { NoiseGrain } from "../NoiseGrain.tsx"
import { SkyWindow } from "../SkyWindow.tsx"
import css from "./DateInput.module.css"

/** How many days each key walks: a day sideways, a week up or down. */
const WALKS: Record<string, number> = {
	ArrowLeft: -1,
	h: -1,
	a: -1,
	ArrowRight: 1,
	l: 1,
	d: 1,
	ArrowUp: -7,
	k: -7,
	w: -7,
	ArrowDown: 7,
	j: 7,
	s: 7,
}
/** How many months each key turns. Shift turns a year. */
const TURNS: Record<string, -1 | 1> = {
	q: -1,
	"[": -1,
	PageUp: -1,
	e: 1,
	"]": 1,
	PageDown: 1,
}
/** Where each typed digit goes in `2026-12-04`. */
const PLACES = [0, 1, 2, 3, 5, 6, 8, 9]

/** A date field: whether its calendar is out, and the digits typed so far. */
const fieldAtoms = atomFamily<{ open: boolean; typed: string }, string>({
	key: `overlakeDeskDate`,
	default: { open: false, typed: `` },
})

/** Under the field, from where it starts; over it when there is no room. */
const MIDDLEWARE = [offset(2), flip(), shift({ padding: 6 })]

/** Eight typed digits as a date, with anything out of range pulled back in. */
function typedDate(digits: string): CalendarDate {
	return clampDay({
		year: Math.min(Math.max(Number(digits.slice(0, 4)), 1900), 2100),
		month: Math.min(Math.max(Number(digits.slice(4, 6)), 1), 12),
		day: Math.max(Number(digits.slice(6, 8)), 1),
	})
}

/** The form date itself: see `FormDate`, which is what lets it hang. */
export function DateInput(props: {
	label: string
	/** The date, as `2026-12-04`. With none, it starts from today. */
	value: string
	onChange: (date: string) => void
}): SpaElement {
	const fieldId = useId()
	const getField = useGetter(fieldAtoms, fieldId)
	const setField = useSetter(fieldAtoms, fieldId)
	const dispose = useDisposal()
	const today = todayDate()
	let grid: HTMLElement | null = null
	// One click of a wheel is one month, and so is one swipe of a trackpad.
	const wheel = new WheelReader(DESK_WHEEL)

	const date = (): CalendarDate => fromIso(props.value) ?? today
	const go = (next: CalendarDate): void => {
		if (next.year < 1900 || next.year > 2100) return
		props.onChange(toIso(next))
		setField((now) => (now.typed === `` ? now : { ...now, typed: `` }))
	}
	const close = (): void => {
		setField((now) =>
			now.open || now.typed !== `` ? { open: false, typed: `` } : now,
		)
	}
	const type = (digit: string): void => {
		const typed = getField().typed + digit
		if (typed.length < PLACES.length) {
			setField({ open: true, typed })
			return
		}
		setField({ open: true, typed: `` })
		props.onChange(toIso(typedDate(typed)))
	}
	/** The date as written, split where the typing has got to. */
	const written = (): [typed: string, rest: string] => {
		const typed = getField().typed
		let text = toIso(date())
		if (typed === ``) return [text, ``]
		for (let index = 0; index < typed.length; index++) {
			const place = PLACES[index]
			if (place === undefined) continue
			text = text.slice(0, place) + typed.charAt(index) + text.slice(place + 1)
		}
		const cut = PLACES[typed.length] ?? text.length
		return [text.slice(0, cut), text.slice(cut)]
	}
	const onWheel = (event: WheelEvent): void => {
		event.preventDefault()
		wheel.hear(event)
		wheel.step(wheelTravel(event).delta, (way) => {
			go(addMonths(date(), way))
		})
	}
	onCleanup(() => {
		wheel.reset()
		grid?.removeEventListener(`wheel`, onWheel)
		dispose(fieldAtoms, fieldId)
	})

	return (
		<date-input class={css.class} data-open={getField().open ? `` : undefined}>
			<date-field
				id={fieldId}
				role="group"
				tabIndex={0}
				data-stop=""
				aria-label={`${props.label}, ${toIso(date())}`}
				onClick={() => {
					setField((now) => ({ open: !now.open, typed: `` }))
				}}
				onBlur={close}
				onKeyDown={(event) => {
					if (event.ctrlKey || event.metaKey || event.altKey) return
					const key =
						event.key.length === 1 ? event.key.toLowerCase() : event.key
					const digit = /^\d$/.test(key)
					if (!getField().open) {
						// Enter goes in. Until then the arrows belong to the form.
						if (digit) type(key)
						else if (key === `Enter` || key === ` `) {
							setField({ open: true, typed: `` })
						} else return
					} else if (digit) type(key)
					else if (key in WALKS) go(addDays(date(), WALKS[key] ?? 0))
					else if (key in TURNS) {
						go(addMonths(date(), (TURNS[key] ?? 0) * (event.shiftKey ? 12 : 1)))
					} else if (key === `t`) go(today)
					else if (key === `Backspace`) {
						setField((now) => ({ ...now, typed: now.typed.slice(0, -1) }))
					} else if (key === `Enter` || key === `Escape`) close()
					else return
					event.preventDefault()
				}}
			>
				<b>{written()[0]}</b>
				<i>{written()[1]}</i>
				<small>{(WEEKDAY_NAMES[weekdayOf(date())] ?? ``).slice(0, 3)}</small>
			</date-field>
			<date-grid
				role="dialog"
				aria-label={`${props.label}: choose a day`}
				floating:reference={
					getField().open ? document.getElementById(fieldId) : null
				}
				floating:placement="bottom-start"
				floating:middleware={MIDDLEWARE}
				ref={(element) => {
					grid?.removeEventListener(`wheel`, onWheel)
					grid = element
					// Not passive: the wheel turns the month, not the page.
					element?.addEventListener(`wheel`, onWheel, { passive: false })
				}}
				onMouseDown={(event) => {
					// Keep the focus in the field, so this is not a blur.
					event.preventDefault()
				}}
			>
				<NoiseGrain />
				<grid-months>
					<SkyWindow depth="tile" />
					{[0, 1, 2].map((ahead) => (
						<button
							key={ahead}
							type="button"
							tabIndex={-1}
							aria-current={ahead === 0}
							onClick={() => {
								go(addMonths(date(), ahead))
							}}
						>
							{MONTH_NAMES[addMonths(date(), ahead).month - 1]}
						</button>
					))}
				</grid-months>
				<grid-head>
					<span>{date().year}</span>
					{WEEKDAY_NAMES.map((name) => (
						<span key={name}>{name.slice(0, 1)}</span>
					))}
				</grid-head>
				<ol>
					{monthWeeks(date().year, date().month).flatMap((week) => [
						<li key={`week ${toIso(week[0] ?? today)}`} data-week="">
							{isoWeek(week[0] ?? today)}
						</li>,
						...week.map((day) => (
							<li
								key={toIso(day)}
								role="button"
								aria-label={toIso(day)}
								aria-pressed={sameDay(day, date())}
								data-outside={day.month === date().month ? undefined : ``}
								data-today={sameDay(day, today) ? `` : undefined}
								onClick={() => {
									go(day)
									close()
								}}
							>
								{day.day}
							</li>
						)),
					])}
				</ol>
				<grid-keys>
					<span>
						<kbd>q e</kbd>month
					</span>
					<span>
						<kbd>t</kbd>today
					</span>
					<span>
						<kbd>0-9</kbd>type it
					</span>
				</grid-keys>
			</date-grid>
		</date-input>
	)
}
