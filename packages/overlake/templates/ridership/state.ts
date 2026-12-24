import { atom, getState, selector, setState } from "atom.io"
import { savedViews } from "overlake/desk"

import type { Metric, Part, Question, Range, Report } from "./data.ts"
import { BLANK_REPORT, METRIC_NAMES } from "./data.ts"

// The report. Your own comes from `openReports`: see the README.

/** The names of the lines, the stations and the tickets, to narrow to. */
export const divisionsAtom = atom<Readonly<Record<Part, readonly string[]>>>({
	key: `divisions`,
	default: { line: [], station: [], ticket: [] },
})

/** How many are riding now, if that is known. */
export const ridingAtom = atom<number | undefined>({
	key: `riding`,
	default: undefined,
})

/** The report in view: the last that came, and the range it is of. */
export const reportAtom = atom<Report & { range: Range }>({
	key: `report`,
	default: BLANK_REPORT,
})

/**
 * Whether the report in view is the one that was asked for. Until it comes,
 * the one before it stays in view, and the bar says so.
 */
export const reportStandingAtom = atom<`asked` | `failed` | `here`>({
	key: `reportStanding`,
	default: `asked`,
})

/** Whether no report has come yet, and what is in view is made up. */
export const reportBlankSelector = selector<boolean>({
	key: `reportBlank`,
	get: ({ get }) => get(reportAtom) === BLANK_REPORT,
})

/**
 * Whether what is in view is only holding the place of the report that was asked
 * for: a blank one, or the one before it. It is drawn the same, but faint.
 */
export const reportLoadingSelector = selector<boolean>({
	key: `reportLoading`,
	get: ({ get }) =>
		get(reportBlankSelector) || get(reportStandingAtom) === `asked`,
})

// What is in view

const divisionSelector = (part: Part) =>
	selector<string[]>({
		key: `${part}Division`,
		get: ({ get }) => [`any`, ...get(divisionsAtom)[part]],
	})

/** What the report can be compared with. */
const AGAINST = [`previous`, `nothing`] as const

/** The ranges, and what the report is narrowed to in all of them. */
export const rideViews = savedViews({
	key: `ride`,
	views: {
		today: {},
		"7 days": {},
		"30 days": {},
		year: {},
	} satisfies Record<Range, object>,
	first: `30 days`,
	shared: true,
	facets: {
		line: divisionSelector(`line`),
		station: divisionSelector(`station`),
		ticket: divisionSelector(`ticket`),
		against: AGAINST,
	},
})

/** Whether the range before is drawn as well. */
export const rideCompareSelector = selector<boolean>({
	key: `rideCompare`,
	get: ({ get }) => get(rideViews.filters).against === undefined,
})

/** Which metric is charted. */
export const rideMetricAtom = atom<Metric>({
	key: `rideMetric`,
	default: `journeys`,
})

/** The point of the chart being read, by the pointer or the keys. */
export const rideReadingAtom = atom<number | undefined>({
	key: `rideReading`,
	default: undefined,
})
// What was being read is not in another range.
rideViews.onTurn(() => {
	setState(rideReadingAtom, undefined)
})

// Where reports come from

let answer: ((question: Question) => Promise<Report> | Report) | undefined
let asked = ``

/**
 * Have the reports made by a function of your own, and ask it for the first.
 * It is given a question, and is asked again whenever that is another one.
 */
export function openReports(
	answerWith: (question: Question) => Promise<Report> | Report,
): void {
	answer = answerWith
	asked = ``
	setState(reportAtom, BLANK_REPORT)
	setState(rideReadingAtom, undefined)
	void ask()
}

async function ask(): Promise<void> {
	if (answer === undefined) return
	const { against: _, ...only } = getState(rideViews.filters)
	const question: Question = { range: getState(rideViews.view), only }
	const asking = JSON.stringify(question)
	if (asking === asked) return
	asked = asking
	try {
		let report = answer(question)
		if (report instanceof Promise) {
			setState(reportStandingAtom, `asked`)
			report = await report
		}
		// Something else may have been asked for since, and this is too late.
		if (asked !== asking) return
		setState(reportAtom, { ...report, range: question.range })
		setState(reportStandingAtom, `here`)
	} catch (thrown) {
		if (asked !== asking) return
		asked = ``
		setState(reportStandingAtom, `failed`)
		console.error(thrown)
	}
}
rideViews.onChange(() => {
	void ask()
})

/** Ask again for the report that did not come. */
export function askAgain(): void {
	void ask()
}

// What can be done

/** Narrow everything to one line, station or ticket; or let it go again. */
export function narrowTo(part: Part, name: string): void {
	const now = getState(rideViews.filters)[part]
	rideViews.set(part, now === name ? `any` : name)
}

/** Compare with the range before, or stop. */
export function compare(): void {
	const now = getState(rideCompareSelector)
	rideViews.set(`against`, now ? `nothing` : `previous`)
}

/** Report a longer range, or a shorter. */
export function turnRange(step: number): void {
	const { names, show, view } = rideViews
	const at = names.indexOf(getState(view))
	show(names[(at + step + names.length) % names.length]!)
}

/** Move the reading along the chart, starting from its far end. */
export function stepReading(step: number): void {
	const count = getState(reportAtom).charts[getState(rideMetricAtom)].now.length
	if (count === 0 || getState(reportBlankSelector)) return
	setState(rideReadingAtom, (at) =>
		Math.max(
			0,
			Math.min(count - 1, (at ?? count - 1) + (at === undefined ? 0 : step)),
		),
	)
}

/** What the figures hold to begin with, and then Shift and each. */
export const RIDE_HOTBAR = [
	...METRIC_NAMES.map((metric) => `chart:${metric}`),
	...Array.from({ length: 10 - METRIC_NAMES.length }, () => null),
	`shorter`,
	`longer`,
	`compare`,
]
