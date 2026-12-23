import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { beforeEach, describe, test } from "node:test"

import type { ReadableToken } from "atom.io"
import { getState, subscribe } from "atom.io"

import * as canvas from "../../stories/desk/canvas-state.ts"
import { openSample as openDispatch } from "../../templates/dispatch/sample.ts"
import * as dispatch from "../../templates/dispatch/state.ts"
import { openSample as openYard } from "../../templates/goods-yard/sample.ts"
import * as yard from "../../templates/goods-yard/state.ts"
import { openSample as openPost } from "../../templates/post-room/sample.ts"
import * as post from "../../templates/post-room/state.ts"
import type { Metric, Report } from "../../templates/ridership/data.ts"
import * as ride from "../../templates/ridership/state.ts"
import { boardSelector } from "../../templates/signal-box/board.ts"
import { isSlow, troubleOf } from "../../templates/signal-box/data.ts"
import { mapSelector } from "../../templates/signal-box/map.ts"
import * as page from "../../templates/signal-box/page.ts"
import { openSample as openSignals } from "../../templates/signal-box/sample.ts"
import * as signal from "../../templates/signal-box/state.ts"
import * as errors from "../../templates/signal-box/errors.ts"

const TEMPLATES = new URL(`../../templates/`, import.meta.url)

describe(`a template is a folder to copy`, () => {
	const names = readdirSync(TEMPLATES, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map(({ name }) => name)
	for (const name of names) {
		const files = readdirSync(new URL(`${name}/`, TEMPLATES))
		test(`${name} has the files that they all have`, () => {
			const app = name
				.split(`-`)
				.map((word) => word[0]!.toUpperCase() + word.slice(1))
				.join(``)
			for (const file of [
				`README.md`,
				`${app}.tsx`,
				`data.ts`,
				`sample.ts`,
				`state.ts`,
			]) {
				assert.ok(files.includes(file), `it has no ${file}`)
			}
		})
		test(`${name} imports what anyone can, and nothing imports its sample`, () => {
			for (const file of files.filter((each) => /\.tsx?$/.test(each))) {
				const text = readFileSync(new URL(`${name}/${file}`, TEMPLATES), `utf8`)
				for (const [, from = ``] of text.matchAll(/ from "([^"]+)"/g)) {
					assert.match(
						from,
						/^(\.\/[\w.-]+|atom\.io|@atom\.io\/spa|overlake(\/desk|\/foundations)?)$/,
						`${file} imports ${from}`,
					)
					assert.notEqual(from, `./sample.ts`, `${file} imports the sample`)
				}
			}
		})
	}
})

/** How often something is worked out while something else is done. */
function times(token: ReadableToken<any>, act: () => void): number {
	let count = 0
	const stop = subscribe(token, () => {
		count++
	})
	act()
	stop()
	return count
}

describe(`one thing done is one change to what is in view`, () => {
	beforeEach(() => {
		openPost({ open: true })
		openDispatch()
		openYard()
	})
	test(`in the post room`, () => {
		const { shown } = post.letterList
		assert.equal(times(shown, post.markDone), 1)
		assert.equal(times(shown, post.postDeeds.undo), 1)
		assert.equal(times(shown, post.toggleStar), 1)
	})
	test(`in dispatch`, () => {
		const { shown } = dispatch.issueList
		dispatch.offer(`status`)
		const choose = () => {
			dispatch.choose(`doing`)
		}
		assert.equal(times(shown, choose), 1)
	})
	test(`in the signal box`, () => {
		openLogAt(Date.now())
		assert.equal(times(signal.signalList.shown, come), 1)
	})
	test(`and in the goods yard only to the books it is in`, () => {
		const { goods, orders, reviews } = yard.yardLists
		const accept = () => {
			yard.setReviewState([`R012`], `accepted`)
		}
		assert.equal(times(reviews.shown, accept), 1)
		assert.equal(times(orders.shown, accept), 0)
		assert.equal(times(goods.shown, accept), 0)
	})
})

test(`the post room's undo and redo are of what was done, not of what was opened`, () => {
	openPost({ open: true })
	const box = (): string =>
		getState(post.letterList.shown)
			.map(({ id }) => id)
			.join()
	const before = box()
	post.markDone()
	const after = box()
	assert.notEqual(after, before)
	post.postDeeds.undo()
	assert.equal(box(), before)
	post.postDeeds.redo()
	assert.equal(box(), after)
	assert.equal(getState(post.postDeeds.state).past.length, 1)
	// Opening a letter is not something to undo.
	post.letterList.step(1)
	assert.equal(getState(post.postDeeds.state).past.length, 1)
	for (let n = 0; n < 60; n++) post.toggleStar()
	assert.equal(getState(post.postDeeds.state).past.length, 50)
})

test(`an answer waits with its letter until it is sent, and sending is undone`, () => {
	openPost({ open: true })
	const [first, second] = getState(post.letterList.shown)
	const texts = (): string[] =>
		getState(post.postDraftsAtom).map((draft) => draft.text)
	post.write(first!, `Thursday works.`)
	post.letterList.step(1)
	assert.equal(getState(post.postWritingAtom), false)
	post.write(second!, `Noted.`)
	assert.deepEqual(texts(), [`Thursday works.`, `Noted.`])
	post.send()
	assert.deepEqual(texts(), [`Thursday works.`])
	post.postDeeds.undo()
	assert.deepEqual(texts(), [`Thursday works.`, `Noted.`])
	// One that is emptied is not an answer begun.
	post.write(second!, ``)
	assert.deepEqual(texts(), [`Thursday works.`])
})

test(`in dispatch each issue is put back as it was, and a new one is taken out`, () => {
	openDispatch()
	const issues = () => getState(dispatch.issuesAtom)
	const before = issues()
	const [first, second] = getState(dispatch.issueList.shown)
	dispatch.issueList.pick(first!.id)
	dispatch.issueList.pick(second!.id)
	dispatch.offer(`status`)
	dispatch.choose(`done`)
	assert.equal(
		getState(dispatch.dispatchDeeds.state).note,
		`2 issues: set status to done`,
	)
	dispatch.dispatchDeeds.undo()
	assert.deepEqual(issues(), before)
	dispatch.addIssue(`Mend the clock`)
	assert.equal(issues().length, before.length + 1)
	dispatch.dispatchDeeds.undo()
	assert.deepEqual(issues(), before)
})

test(`in the goods yard each good keeps its own changes, and any book is undone`, () => {
	openYard()
	const [first, second] = getState(yard.goodsAtom)
	const good = (id: string) =>
		getState(yard.goodsAtom).find((each) => each.id === id)
	const drafts = (): string[] =>
		getState(yard.goodDraftsAtom).map(({ id }) => id)
	yard.draftGood(first!.id, { name: `Lamp` })
	yard.draftGood(second!.id, { price: 5 })
	yard.draftGood(first!.id, { stock: 7 })
	assert.deepEqual(drafts(), [first!.id, second!.id])
	yard.keepGood(first!.id)
	assert.deepEqual(good(first!.id), { ...first, name: `Lamp`, stock: 7 })
	assert.deepEqual(drafts(), [second!.id])
	yard.putGoodBack(second!.id)
	assert.deepEqual(good(second!.id), second)
	const review = getState(yard.reviewsAtom).find(
		(each) => each.state === `waiting`,
	)!
	yard.setReviewState([review.id], `rejected`)
	assert.equal(
		getState(yard.yardDeeds.state).note,
		`review ${review.id} turned away`,
	)
	for (let n = 0; n < 3; n++) yard.yardDeeds.undo()
	assert.deepEqual(good(first!.id), first)
	assert.deepEqual(drafts().sort(), [first!.id, second!.id].sort())
	assert.equal(
		getState(yard.reviewsAtom).find((each) => each.id === review.id)?.state,
		`waiting`,
	)
})

test(`the canvas undoes what a person did, and nothing before it`, () => {
	const marks = (): number => getState(canvas.canvasMarksAtom).length
	canvas.resetCanvas()
	canvas.fitCanvas(600, 400)
	const fitted = getState(canvas.canvasMarksAtom)
	canvas.undoCanvas()
	assert.equal(getState(canvas.canvasMarksAtom), fitted)
	canvas.markCanvas(`flag`, 10, 10)
	canvas.toggleCanvasGrid()
	canvas.undoCanvas()
	assert.equal(getState(canvas.canvasGridAtom), true)
	assert.equal(marks(), fitted.length + 1)
	canvas.undoCanvas()
	assert.equal(marks(), fitted.length)
	canvas.redoCanvas()
	assert.equal(marks(), fitted.length + 1)
	for (let n = 0; n < 60; n++) canvas.markCanvas(`note`, n, 200)
	for (let n = 0; n < 60; n++) canvas.undoCanvas()
	assert.equal(marks(), fitted.length + 11)
})

test(`a report that comes too late is not shown`, async () => {
	const each = <T>(value: T): Record<Metric, T> => ({
		journeys: value,
		riders: value,
		minutes: value,
		"on time": value,
	})
	const charts = each({ now: [], before: [] })
	const figures = each({ now: 0, before: 0 })
	const answers: ((name: string) => void)[] = []
	const shown = (): string | undefined =>
		getState(ride.reportAtom).parts.line[0]?.name
	ride.rideViews.reset(`today`)
	ride.openReports(
		() =>
			new Promise<Report>((resolve) => {
				answers.push((name) => {
					const line = [{ name, value: 1 }]
					resolve({ charts, figures, parts: { line, station: [], ticket: [] } })
				})
			}),
	)
	assert.equal(getState(ride.reportStandingAtom), `asked`)
	// Until one comes the page is drawn from a blank one, which is not to be read.
	assert.equal(getState(ride.reportBlankSelector), true)
	ride.stepReading(1)
	assert.equal(getState(ride.rideReadingAtom), undefined)
	ride.rideViews.show(`year`)
	// Comparing asks for nothing: the report has the range before as well.
	ride.compare()
	assert.equal(answers.length, 2)
	answers[1]!(`the year's`)
	await new Promise(setImmediate)
	assert.equal(shown(), `the year's`)
	assert.equal(getState(ride.reportStandingAtom), `here`)
	assert.equal(getState(ride.reportLoadingSelector), false)
	answers[0]!(`today's`)
	await new Promise(setImmediate)
	assert.equal(shown(), `the year's`)
})

test(`a report that does not come can be asked for again`, async (context) => {
	context.mock.method(console, `error`, () => {})
	let asked = 0
	ride.openReports(() => {
		asked++
		return Promise.reject(new Error(`down`))
	})
	await new Promise(setImmediate)
	assert.equal(getState(ride.reportStandingAtom), `failed`)
	assert.equal(getState(ride.reportLoadingSelector), true)
	ride.askAgain()
	await new Promise(setImmediate)
	assert.equal(asked, 2)
})

/** The sample's log, ending at a moment. */
function openLogAt(end: number): void {
	openSignals()()
	const log = getState(signal.signalLogAtom)
	const later = end - log.at(-1)!.at
	page.openLog(log.map((each) => ({ ...each, at: each.at + later })))
}

let comings = 0
/** A request comes, now. */
function come(): void {
	const like = getState(signal.signalLogAtom).at(-1)!
	page.arrive({ ...like, id: `come-${comings++}`, at: Date.now() })
}

/** The ids of the requests on the page in view. */
function onPage(): string[] {
	return getState(page.pageSelector).rows.map(({ id }) => id)
}

describe(`in the signal box`, () => {
	beforeEach(() => {
		openLogAt(Date.now())
		page.setRoom(20)
	})
	test(`a full page is not moved by what arrives`, () => {
		const before = onPage()
		assert.equal(before.length, 20)
		come()
		come()
		assert.deepEqual(onPage(), before)
		assert.equal(getState(page.pageSelector).fresh, 2)
		page.turnPage(1)
		assert.equal(onPage().length, 2)
		come()
		assert.equal(onPage().length, 3)
		assert.equal(getState(page.pageSelector).fresh, 0)
	})
	test(`and followed, it is turned by the first that has no room on it`, () => {
		page.follow()
		come()
		assert.equal(onPage().length, 1)
		for (let n = 0; n < 19; n++) come()
		assert.equal(onPage().length, 20)
		come()
		assert.equal(onPage().length, 1)
	})
	test(`narrowed while it is filling, the page is a full one`, () => {
		come()
		page.turnPage(1)
		assert.equal(onPage().length, 1)
		signal.signalViews.show(`billing`)
		assert.equal(onPage().length, 20)
		signal.signalViews.show(`all`)
		assert.equal(onPage().length, 20)
	})
	test(`a view has what the rows, the board and the errors mark`, () => {
		const log = getState(signal.signalLogAtom)
		const idsOf = (some: readonly { id: string }[]): string[] =>
			some.map(({ id }) => id).sort()
		signal.signalViews.show(`errors`)
		const failed = log.filter((each) => troubleOf(each) === `error`)
		assert.ok(failed.length > 0)
		assert.deepEqual(idsOf(getState(signal.signalList.shown)), idsOf(failed))
		assert.deepEqual(
			idsOf(getState(errors.errorsSelector).flatMap(({ hits }) => hits)),
			idsOf(failed),
		)
		signal.signalViews.show(`slow`)
		const slow = log.filter(isSlow)
		assert.ok(slow.length > 0)
		assert.deepEqual(idsOf(getState(signal.signalList.shown)), idsOf(slow))
	})
	test(`a service that is not listed is on neither the board nor the map`, () => {
		const board = getState(boardSelector)
		const map = getState(mapSelector)
		const like = getState(signal.signalLogAtom).at(-1)!
		page.arrive({ ...like, id: `unlisted`, host: `other`, status: 500 })
		assert.deepEqual(getState(boardSelector).marks, board.marks)
		assert.deepEqual(getState(mapSelector), map)
		assert.ok(
			getState(errors.errorsSelector).some(({ host }) => host === `other`),
		)
	})
	test(`the errors are counted by kind, and one looked at is not new`, () => {
		const kinds = getState(errors.errorsSelector)
		const count = getState(signal.signalLogAtom).filter(
			({ status }) => status >= 500,
		).length
		assert.equal(
			kinds.reduce((sum, { hits }) => sum + hits.length, 0),
			count,
		)
		assert.equal(new Set(kinds.map(({ kind }) => kind)).size, kinds.length)
		const unread = kinds.find((each) => each.unread > 0)
		assert.ok(unread)
		errors.lookAt(unread.latest)
		assert.ok(onPage().includes(unread.latest.id))
		assert.equal(
			getState(errors.errorsSelector).find(({ kind }) => kind === unread.kind)
				?.unread,
			0,
		)
	})
	test(`a full log lets go of its oldest, however long it has been`, (context) => {
		const minutes = (count: number): number => count * 60_000
		const start = Date.UTC(2026, 0, 1, 12, 5)
		context.mock.timers.enable({ apis: [`Date`], now: start })
		openLogAt(Date.now())
		assert.equal(getState(signal.signalFromAtom), start - minutes(35))
		context.mock.timers.setTime(start + minutes(5))
		come()
		assert.equal(getState(signal.signalFromAtom), start - minutes(25))
		assert.ok(getState(signal.signalLogAtom)[0]!.at >= start - minutes(25))
		assert.equal(onPage().length, 20)
		context.mock.timers.setTime(start + minutes(125))
		come()
		const from = getState(signal.signalFromAtom)
		assert.ok(start + minutes(125) < from + signal.SPAN)
		assert.equal(getState(signal.signalLogAtom).length, 1)
		assert.equal(onPage().length, 1)
	})
})
