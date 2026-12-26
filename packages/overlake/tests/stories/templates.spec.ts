// cspell:ignore posinset setsize
// cspell:ignore Northfield
import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

function story(id: string): string {
	return `/iframe.html?id=templates--${id}&viewMode=story&globals=skyShows:off;grain:off`
}

async function open(
	page: Page,
	id: string,
	width: number,
	height = 900,
): Promise<void> {
	await page.setViewportSize({ width, height })
	await page.goto(story(id))
	await page.locator(`desk-frame`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	await page.locator(`desk-frame`).focus()
}

/** Nothing in a template is reached by scrolling sideways. */
async function runsOver(page: Page): Promise<boolean> {
	return page.evaluate(
		() => document.documentElement.scrollWidth > window.innerWidth,
	)
}

test.describe(`signal box`, () => {
	test(`the keys move the cursor, open a request beside the log and close it`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const rows = page.locator(`signal-row`)
		await expect(rows.first()).toHaveAttribute(`data-cursor`, ``)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`j`)
		await expect(rows.nth(2)).toHaveAttribute(`data-cursor`, ``)
		await page.keyboard.press(`Enter`)
		await expect(rows.nth(2)).toHaveAttribute(`aria-selected`, `true`)
		const detail = page.locator(`record-sheet`)
		await expect(detail).toBeVisible()
		// Beside the log, not over it.
		const log = await page.locator(`signal-list`).boundingBox()
		const opened = await detail.boundingBox()
		expect((opened?.x ?? 0) >= (log?.x ?? 0) + (log?.width ?? 0)).toBe(true)
		// What is open follows the cursor, as a reading pane does.
		await page.keyboard.press(`j`)
		await expect(rows.nth(3)).toHaveAttribute(`aria-selected`, `true`)
		await page.keyboard.press(`Escape`)
		await expect(detail).toHaveCount(0)
		expect(await runsOver(page)).toBe(false)
	})

	test(`in a phone's room a request takes the log's place`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 390, 844)
		await page.locator(`signal-row`).nth(1).click()
		await expect(page.locator(`record-sheet`)).toBeVisible()
		await expect(page.locator(`signal-list`)).toBeHidden()
		await page.getByRole(`button`, { name: `back to the log` }).click()
		await expect(page.locator(`signal-list`)).toBeVisible()
		expect(await runsOver(page)).toBe(false)
	})

	test(`a saved view keeps its own filters, and the log follows them`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const views = page.locator(`desk-frame > frame-head nav > button`)
		await views.filter({ hasText: `errors` }).click()
		const codes = page.locator(`signal-row > b`)
		const count = await codes.count()
		expect(count).toBeGreaterThan(0)
		for (const code of await codes.allTextContents()) {
			expect(Number(code)).toBeGreaterThanOrEqual(500)
		}
		// A filter set in one view stays in that view.
		await page.getByRole(`button`, { name: `host: any` }).click()
		await page.getByRole(`menuitem`, { name: `api` }).click()
		for (const host of await page
			.locator(`signal-row > span[data-of="host"]`)
			.allTextContents()) {
			expect(host).toBe(`api`)
		}
		await views.filter({ hasText: `all` }).click()
		await expect(page.getByRole(`button`, { name: `host: any` })).toBeVisible()
		await views.filter({ hasText: `errors` }).click()
		await expect(page.getByRole(`button`, { name: `host: api` })).toBeVisible()
	})

	test(`a query typed in the bar narrows the log, and Escape takes it back`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const rows = page.locator(`signal-row`)
		// Only the rows in view are drawn, so the bar is asked how many there are.
		const said = page.locator(`bar-said`)
		await expect(said).toContainText(/\d+ requests/)
		const count = Number.parseInt(
			/(\d+) requests/.exec((await said.textContent()) ?? ``)?.[1] ?? ``,
			10,
		)
		await page.keyboard.press(`/`)
		const query = page.getByRole(`textbox`, { name: `query` })
		await expect(query).toBeFocused()
		await query.fill(`host:billing status:2xx`)
		await expect(said).toContainText(new RegExp(`\\d+ of ${count}`))
		expect(await rows.count()).toBeGreaterThan(0)
		for (const host of await page
			.locator(`signal-row > span[data-of="host"]`)
			.allTextContents()) {
			expect(host).toBe(`billing`)
		}
		await page.keyboard.press(`Escape`)
		await expect(said).toContainText(`${count} requests`)
		await page.keyboard.press(`/`)
		await query.fill(`refunds`)
		await page.keyboard.press(`Enter`)
		await expect(query).toHaveCount(0)
		for (const path of await page
			.locator(`signal-row > span[data-of="path"]`)
			.allTextContents()) {
			expect(path).toContain(`refunds`)
		}
	})

	/**
	 * Where each request on the page in view stands, by its id: its line, not
	 * its own box, which is a hair smaller while it fades in on that line.
	 */
	const places = (page: Page): Promise<Record<string, number>> =>
		page.locator(`signal-page[data-state="in"]`).evaluate((sheet) => {
			const { top } = sheet.getBoundingClientRect()
			return Object.fromEntries(
				[...sheet.querySelectorAll<HTMLElement>(`signal-row`)].map((row) => [
					row.dataset[`id`],
					Math.round(top + row.offsetTop),
				]),
			)
		})

	test(`nothing on the page moves as requests come: they wait, or fill its empty lines`, async ({
		page,
	}) => {
		await open(page, `signal-box`, 1440)
		// Nothing that was there when it opened arrives.
		await expect(page.locator(`signal-row[data-fresh]`)).toHaveCount(0)
		const before = await places(page)
		const news = page.getByRole(`button`, { name: /^\d+ new$/ })
		await expect(news).toBeVisible()
		expect(await places(page)).toEqual(before)
		// Turned, the page has what is new, and room under it.
		await page.keyboard.press(`d`)
		await expect(news).toHaveCount(0)
		await expect(page.locator(`signal-page`)).toHaveCount(1)
		const turned = await places(page)
		expect(Object.keys(turned).length).toBeLessThan(10)
		expect(Object.keys(turned).filter((id) => id in before)).toEqual([])
		// More come, and those that were there are where they were.
		await expect
			.poll(async () => Object.keys(await places(page)).length)
			.toBeGreaterThan(Object.keys(turned).length + 1)
		const filled = await places(page)
		expect(
			Object.entries(turned).filter(([id, top]) => filled[id] !== top),
		).toEqual([])
	})

	test(`a page that is turned goes all the way out of view, and is gone`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const before = await places(page)
		// What each page does is noted in the page, for the turn is a short one.
		await page.evaluate(() => {
			const noted: string[] = []
			Object.assign(window, { noted })
			document.addEventListener(`animationstart`, (event) => {
				const { target } = event
				if (!(target instanceof Element) || target.localName !== `signal-page`)
					return
				const [animation] = target.getAnimations()
				animation?.finish()
				const view = target.parentElement!.getBoundingClientRect()
				const box = target.getBoundingClientRect()
				noted.push(
					`${target.getAttribute(`data-state`)} ${
						box.top >= view.bottom - 1
							? `under`
							: box.bottom <= view.top + 1
								? `over`
								: `in view`
					}`,
				)
			})
		})
		await page.keyboard.press(`a`)
		await expect(page.locator(`signal-page`)).toHaveCount(1)
		// Going back is going up the log, so the old page goes down and out.
		expect(
			await page.evaluate(() =>
				(window as unknown as { noted: string[] }).noted.toSorted(),
			),
		).toEqual([`in in view`, `out under`])
		const older = await places(page)
		expect(Object.keys(older).filter((id) => id in before)).toEqual([])
		// The cursor turns the page too, going past its end.
		const rows = page.locator(`signal-page[data-state="in"] signal-row`)
		const count = await rows.count()
		for (let n = 0; n < count; n++) await page.keyboard.press(`s`)
		await expect(rows.first()).toHaveAttribute(`data-cursor`, ``)
		await expect(page.locator(`signal-page`)).toHaveCount(1)
		expect(await places(page)).toEqual(before)
	})

	test(`followed, a full page turns by itself`, async ({ page }) => {
		await open(page, `signal-box`, 1440)
		const before = await places(page)
		await page.keyboard.press(`f`)
		await expect(page.locator(`bar-said`)).toContainText(`following`)
		await expect
			.poll(async () => Object.keys(await places(page)).length)
			.toBeLessThan(Object.keys(before).length)
		// To go back is to stop following.
		await page.keyboard.press(`a`)
		await expect(page.locator(`bar-said`)).not.toContainText(`following`)
	})

	test(`the map's window is the page: a press or a drag on it goes there`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const map = page.locator(`map-lanes`)
		const window = page.locator(`map-window`)
		const at = await map.boundingBox()
		const x = at!.x + at!.width / 2
		const middle = async (): Promise<number> => {
			const box = await window.boundingBox()
			return (box!.y + box!.height / 2 - at!.y) / at!.height
		}
		const first = page
			.locator(`signal-page[data-state="in"] signal-row > time`)
			.first()
		await page.mouse.click(x, at!.y + at!.height * 0.5)
		// The map is forty minutes from 16:20, so half way down it is 16:40.
		await expect(first).toContainText(/16:(39|40)/)
		await expect.poll(middle).toBeCloseTo(0.5, 1)
		await page.mouse.move(x, at!.y + at!.height * 0.5)
		await page.mouse.down()
		await page.mouse.move(x, at!.y + at!.height * 0.3, { steps: 4 })
		await expect(first).toContainText(/16:3[12]/)
		// Carried, a page is simply there: none is sent away.
		await expect(page.locator(`signal-page`)).toHaveCount(1)
		await page.mouse.up()
		await expect(first).toContainText(/16:3[12]/)
	})

	test(`an error is marked until it is looked at, and its lines go home to the map`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const errors = page.locator(`signal-errors li > button`)
		const lines = page.locator(`signal-errors path`)
		await expect(lines).toHaveCount(await errors.count())
		const media = errors.filter({ hasText: `502 media` })
		const unread = page.locator(`signal-board li`, { hasText: `media` })
		await expect(media).toHaveAttribute(`data-unread`, ``)
		await expect(unread).toHaveText(`media1`)
		await media.click()
		await expect(media).not.toHaveAttribute(`data-unread`)
		await expect(unread).toHaveText(`media0`)
		// The page is where it was, with the cursor on it.
		const cursor = page.locator(
			`signal-page[data-state="in"] signal-row[data-cursor]`,
		)
		await expect(cursor).toContainText(`502`)
		await expect(cursor).toContainText(`16:41`)
		// Lit, it has a line to each of the times it happened.
		await expect(media).toContainText(`×2`)
		await expect(page.locator(`signal-errors path[data-lit]`)).toHaveCount(2)
		// The keys are still the frame's, and `n` goes to one not looked at.
		await page.keyboard.press(`n`)
		await expect(cursor).not.toContainText(`media`)
		await expect(cursor.locator(`b`)).toHaveText(/^5/)
	})

	test(`every line with an error or a warning has a mark in its margin, and no other has`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		await page
			.locator(`signal-errors li > button`, { hasText: `502 media` })
			.click()
		await expect(page.locator(`signal-page`)).toHaveCount(1)
		const rows = await page.locator(`signal-row`).evaluateAll((all) =>
			all.map((row) => {
				const mark = row.querySelector(`row-mark`)
				const time = row.querySelector(`time`)!
				const start =
					time.getBoundingClientRect().left +
					Number.parseFloat(getComputedStyle(time).paddingLeft)
				return {
					wrong:
						row.hasAttribute(`data-fault`) || row.hasAttribute(`data-slow`),
					server: row.getAttribute(`data-fault`) === `error`,
					mark: mark?.getAttribute(`data-of`),
					clear:
						mark === null ||
						mark.firstElementChild!.getBoundingClientRect().right <= start,
				}
			}),
		)
		expect(rows.some(({ server }) => server)).toBe(true)
		expect(rows.some(({ mark }) => mark === `warn`)).toBe(true)
		expect(
			rows.filter(
				({ wrong, server, mark }) =>
					mark !== (server ? `error` : wrong ? `warn` : undefined),
			),
		).toEqual([])
		expect(rows.filter(({ clear }) => !clear)).toEqual([])
	})

	test(`a press on the board turns the log to that moment`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const board = await page.locator(`board-cells`).boundingBox()
		// Six cells to a minute, and the sixth minute across is 16:45.
		await page.mouse.click(
			board!.x + (board!.width * 33.5) / 60,
			board!.y + board!.height / 2,
		)
		const times = page.locator(`signal-page[data-state="in"] signal-row > time`)
		await expect(times.nth(11)).toContainText(/16:45:[34]/)
	})

	test(`moving the cursor changes the row it leaves and the row it goes to, and no other`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const rows = page.locator(`signal-row`)
		const list = page.locator(`signal-page`)
		await page.keyboard.press(`j`)
		await expect(rows.nth(1)).toHaveAttribute(`data-cursor`, ``)
		// Whatever is changed in the list from here on, until it is asked.
		await list.evaluate((view) => {
			const changed = new Set<Node>()
			new MutationObserver((changes) => {
				for (const { target } of changes)
					if (target !== view) changed.add(target)
				const count = String(changed.size)
				if (view.getAttribute(`data-changed`) !== count)
					view.setAttribute(`data-changed`, count)
			}).observe(view, {
				subtree: true,
				childList: true,
				characterData: true,
				attributes: true,
			})
		})
		await page.keyboard.press(`j`)
		await expect(rows.nth(2)).toHaveAttribute(`data-cursor`, ``)
		await expect(list).toHaveAttribute(`data-changed`, `2`)
	})
})

test.describe(`dispatch`, () => {
	test(`v picks, and a field set from the bar changes every selected issue`, async ({
		page,
	}) => {
		await open(page, `dispatch`, 1440)
		const rows = page.locator(`dispatch-row`)
		await page.keyboard.press(`v`)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`v`)
		await expect(
			page.locator(`dispatch-row[aria-selected="true"]`),
		).toHaveCount(2)
		const ids = await page
			.locator(`dispatch-row[aria-selected="true"]`)
			.evaluateAll((all) => all.map((row) => row.getAttribute(`data-id`)))
		await page.keyboard.press(`t`)
		const choice = page.locator(`bar-choice`)
		await expect(choice).toBeVisible()
		await expect(choice.locator(`small`)).toHaveText(/2 issues/i)
		// The choice stands on the bar, and leaves the rows it is for in view.
		const bar = await page.locator(`command-bar`).boundingBox()
		const offered = await choice.boundingBox()
		expect(
			Math.abs((offered?.y ?? 0) + (offered?.height ?? 0) - (bar?.y ?? 0)),
		).toBeLessThan(2)
		await page.keyboard.press(`5`)
		await expect(choice).toHaveCount(0)
		await expect(
			page.locator(`dispatch-row[aria-selected="true"]`),
		).toHaveCount(0)
		// Done issues leave the open view.
		for (const id of ids) {
			await expect(page.locator(`dispatch-row[data-id="${id}"]`)).toHaveCount(0)
		}
		await page
			.locator(`desk-frame > frame-head nav > button`)
			.filter({ hasText: `all` })
			.click()
		for (const id of ids) {
			await expect(page.locator(`dispatch-row[data-id="${id}"]`)).toBeVisible()
		}
		expect(await rows.count()).toBeGreaterThan(100)
	})

	test(`a field pressed beside the list is set on the issue it is of, wherever the cursor is`, async ({
		page,
	}) => {
		await open(page, `dispatch`, 1440)
		const rows = page.locator(`dispatch-row`)
		await rows.nth(1).click()
		const id = await rows.nth(1).getAttribute(`data-id`)
		// On its way to the issue, the pointer goes over another row.
		await rows.nth(4).hover()
		await page.locator(`record-sheet dd button`).first().click()
		await expect(page.locator(`bar-choice small`)).toHaveText(
			new RegExp(`status: ${id}`, `i`),
		)
	})

	test(`the seals stand in one line down a list, and down each column of a board`, async ({
		page,
	}) => {
		for (const [id, width] of [
			[`dispatch`, 1440],
			[`dispatch`, 390],
			[`dispatch-as-board`, 1440],
			[`dispatch-as-board`, 834],
			[`dispatch-as-board`, 390],
		] as const) {
			await open(page, id, width)
			const lines = await page
				.locator(`dispatch-row`)
				.first()
				.locator(`xpath=ancestor::desk-frame`)
				.evaluate((frame) =>
					[...frame.querySelectorAll(`dispatch-row`)].reduce<
						Record<string, number[]>
					>((found, row) => {
						const list = row.closest(`section`)?.ariaLabel ?? `list`
						const at = row.querySelector(`row-seal`)?.getBoundingClientRect()
						found[list] = [
							...new Set([...(found[list] ?? []), Math.round(at?.x ?? -1)]),
						]
						return found
					}, {}),
				)
			for (const [list, places] of Object.entries(lines)) {
				expect(places.length, `${id} at ${width}, ${list}`).toBe(1)
			}
		}
	})

	test(`when the cursor's issue leaves the view, the cursor is on the one that takes its place`, async ({
		page,
	}) => {
		await open(page, `dispatch`, 1440)
		const rows = page.locator(`dispatch-row`)
		for (let down = 0; down < 6; down++) await page.keyboard.press(`j`)
		const gone = await rows.nth(6).getAttribute(`data-id`)
		const after = await rows.nth(7).getAttribute(`data-id`)
		await page.keyboard.press(`t`)
		await page.keyboard.press(`5`)
		await expect(page.locator(`dispatch-row[data-id="${gone}"]`)).toHaveCount(0)
		await expect(rows.nth(6)).toHaveAttribute(`data-id`, after ?? ``)
		await expect(rows.nth(6)).toHaveAttribute(`data-cursor`, ``)
		await page.keyboard.press(`j`)
		await expect(rows.nth(7)).toHaveAttribute(`data-cursor`, ``)
	})

	test(`the board shows whole columns, and brings the cursor's column into view`, async ({
		page,
	}) => {
		await open(page, `dispatch-as-board`, 834, 1000)
		const columns = page.locator(`dispatch-board > section`)
		await expect(columns).toHaveCount(2)
		expect(await runsOver(page)).toBe(false)
		await page.keyboard.press(`l`)
		await page.keyboard.press(`l`)
		await expect(columns).toHaveCount(2)
		await expect(columns.nth(1)).toHaveAttribute(`aria-label`, `todo`)
		await expect(
			columns.nth(1).locator(`dispatch-row[data-cursor]`),
		).toHaveCount(1)
		await page.setViewportSize({ width: 1440, height: 1000 })
		await expect(columns).toHaveCount(4)
		await page.setViewportSize({ width: 390, height: 844 })
		await expect(columns).toHaveCount(1)
		await expect(columns.nth(0)).toHaveAttribute(`aria-label`, `todo`)
		expect(await runsOver(page)).toBe(false)
	})

	test(`b turns the list into a board and back, keeping the cursor`, async ({
		page,
	}) => {
		await open(page, `dispatch`, 1440)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`j`)
		const id = await page
			.locator(`dispatch-row[data-cursor]`)
			.getAttribute(`data-id`)
		await page.keyboard.press(`b`)
		await expect(page.locator(`dispatch-board`)).toBeVisible()
		await expect(page.locator(`dispatch-row[data-cursor]`)).toHaveAttribute(
			`data-id`,
			id ?? ``,
		)
		await page.keyboard.press(`b`)
		await expect(page.locator(`dispatch-list`)).toBeVisible()
	})

	test(`n writes a new issue from the bar`, async ({ page }) => {
		await open(page, `dispatch`, 1440)
		await page.keyboard.press(`n`)
		const title = page.getByRole(`textbox`, { name: `new` })
		await expect(title).toBeFocused()
		await title.fill(`Show the platform on the lock screen`)
		await page.keyboard.press(`Enter`)
		const made = page.locator(`dispatch-row[data-cursor]`)
		await expect(made).toContainText(`Show the platform on the lock screen`)
	})

	test(`on a phone the bar's icons change what is selected, from a choice the width of the bar`, async ({
		page,
	}) => {
		await open(page, `dispatch`, 390, 844)
		await page
			.locator(`dispatch-row`)
			.nth(3)
			.click({ modifiers: [`Shift`] })
		await expect(page.locator(`bar-count`)).toBeVisible()
		await page.getByRole(`button`, { name: `change the priority` }).click()
		const choice = page.locator(`bar-choice`)
		const box = await choice.boundingBox()
		const bar = await page.locator(`command-bar`).boundingBox()
		expect(Math.round(box?.width ?? 0)).toBe(Math.round(bar?.width ?? 0))
		await choice.getByRole(`button`, { name: `urgent` }).click()
		await expect(
			page.locator(`dispatch-row`).nth(0).locator(`i`),
		).toHaveAttribute(`data-mark`, `alarm`)
	})
})

test.describe(`the open record`, () => {
	for (const [template, columns] of [
		[`goods-yard`, 2],
		[`post-room`, 3],
		[`dispatch`, 2],
		[`signal-box-still`, 2],
	] as const) {
		test(`${template}: a record opens, gives way to the next, and closes, and the list is still there`, async ({
			page,
		}) => {
			const thrown: string[] = []
			page.on(`pageerror`, (error) => thrown.push(error.message))
			await open(page, template, 1440)
			const shown = page.locator(`desk-frame frame-column:visible`)
			// The post room opens with a letter out.
			if ((await shown.count()) > 1) await page.keyboard.press(`Escape`)
			for (let time = 0; time < 2; time++) {
				await expect(shown).toHaveCount(1)
				await page.keyboard.press(`Enter`)
				await expect(shown).toHaveCount(columns)
				await page.keyboard.press(`j`)
				await expect(shown).toHaveCount(columns)
				await page.keyboard.press(`Escape`)
			}
			await expect(shown).toHaveCount(1)
			await expect(page.locator(`[data-cursor]`).first()).toBeVisible()
			expect(thrown).toEqual([])
		})
	}
})

test.describe(`a long list`, () => {
	// Each row of these works out its text with a call that nothing else there
	// makes for every row, so the calls say how many rows were drawn again.
	for (const { template, list, counts } of [
		{ template: `goods-yard`, list: `ledger-table`, counts: `money` },
		{ template: `dispatch`, list: `dispatch-list`, counts: `labels` },
	] as const) {
		test(`${template}: going from one open record to the next draws only the rows concerned`, async ({
			page,
		}) => {
			await page.addInitScript((what) => {
				const counted = window as unknown as { rowsDrawn: number }
				counted.rowsDrawn = 0
				/* eslint-disable @typescript-eslint/unbound-method */
				const { toFixed } = Number.prototype
				const { join } = Array.prototype
				/* eslint-enable @typescript-eslint/unbound-method */
				Number.prototype.toFixed = function (digits) {
					if (what === `money`) counted.rowsDrawn++
					return toFixed.call(this, digits)
				}
				Array.prototype.join = function (between) {
					if (what === `labels` && between === ` · `) counted.rowsDrawn++
					return join.call(this, between)
				}
			}, counts)
			await open(page, template, 1440)
			const cursor = page.locator(`${list} [data-cursor]`)
			await page.keyboard.press(`Enter`)
			await expect(page.locator(`${list} [data-open]`)).toHaveCount(1)
			const was = (await cursor.getAttribute(`data-id`)) ?? ``
			const drawn = () =>
				page.evaluate(
					() => (window as unknown as { rowsDrawn: number }).rowsDrawn,
				)
			const before = await drawn()
			await page.keyboard.press(`j`)
			await expect(cursor).not.toHaveAttribute(`data-id`, was)
			await expect(page.locator(`${list} [data-open]`)).toHaveAttribute(
				`data-id`,
				(await cursor.getAttribute(`data-id`)) ?? ``,
			)
			expect((await drawn()) - before).toBeLessThan(40)
		})
	}

	test(`a ledger draws the rows near the view, and the keys and the wheel reach the rest`, async ({
		page,
	}) => {
		await open(page, `goods-yard`, 1440)
		const rows = page.locator(`ledger-table li[data-id]`)
		const all = Number(await rows.first().getAttribute(`aria-setsize`))
		expect(all).toBeGreaterThan(200)
		expect(await rows.count()).toBeLessThan(100)
		for (let press = 0; press < 90; press++) await page.keyboard.press(`j`)
		const cursor = page.locator(`ledger-table li[data-cursor]`)
		await expect(cursor).toHaveAttribute(`aria-posinset`, `91`)
		const inView = () =>
			cursor.evaluate((row) => {
				const box = row.getBoundingClientRect()
				const list = row.parentElement!.getBoundingClientRect()
				return box.top >= list.top && box.bottom <= list.bottom + 1
			})
		await expect.poll(inView).toBe(true)
		await page.locator(`ledger-table > ol`).evaluate((list) => {
			list.scrollTop = list.scrollHeight
		})
		await expect(rows.last()).toHaveAttribute(`aria-posinset`, String(all))
		expect(await rows.count()).toBeLessThan(100)
	})
})

/** Undo, as the bar names it. */
const undoOf = (page: Page) =>
	page.locator(`command-bar bar-keys button`).filter({ hasText: /undo/ })

test.describe(`what was done is said, and can be undone`, () => {
	test(`in dispatch, to many at once, and a title half written waits`, async ({
		page,
	}) => {
		await open(page, `dispatch`, 1440)
		const said = page.locator(`bar-said`)
		const rows = page.locator(`dispatch-row`)
		const before = await rows.count()
		await expect(undoOf(page)).toHaveCount(0)
		await page.keyboard.press(`v`)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`v`)
		await page.keyboard.press(`t`)
		await page.keyboard.press(`5`)
		await expect(said).toContainText(/2 issues: /)
		await expect(rows).toHaveCount(before - 2)
		await expect(undoOf(page)).toBeVisible()
		await undoOf(page).click()
		await expect(rows).toHaveCount(before)
		await expect(said).toContainText(`undone`)
		await expect(undoOf(page)).toHaveCount(0)
		const line = page.getByPlaceholder(`what is to be done`)
		await page.keyboard.press(`n`)
		await page.keyboard.type(`Mend the`)
		await page.keyboard.press(`Escape`)
		await expect(line).toHaveCount(0)
		await page.keyboard.press(`n`)
		await expect(line).toHaveValue(`Mend the`)
		await page.keyboard.type(` clock`)
		await page.keyboard.press(`Enter`)
		await expect(rows.filter({ hasText: `Mend the clock` })).toHaveCount(1)
		await page.keyboard.press(`n`)
		await expect(line).toHaveValue(``)
	})

	test(`in the goods yard, where each good keeps its own changes`, async ({
		page,
	}) => {
		await open(page, `goods-yard`, 1440)
		await page.keyboard.press(`e`)
		const rows = page.locator(`ledger-table li[data-id]`)
		const name = page.locator(`record-sheet input`).first()
		const [first, second] = [rows.nth(0), rows.nth(1)]
		await first.click()
		const was = await name.inputValue()
		await name.fill(`Lamp`)
		await second.click()
		await name.fill(`Clock`)
		await first.click()
		await expect(name).toHaveValue(`Lamp`)
		await expect(page.locator(`bar-said`)).toContainText(/\S+, \S+ not kept/)
		await page
			.locator(`record-sheet button`)
			.filter({ hasText: /^keep/ })
			.click()
		await expect(first).toContainText(`Lamp`)
		await expect(undoOf(page)).toBeVisible()
		await undoOf(page).click()
		await expect(first).toContainText(was)
		// What was written is not lost by undoing it either.
		await expect(name).toHaveValue(`Lamp`)
		await second.click()
		await expect(name).toHaveValue(`Clock`)
	})

	test(`undo has room on the bar at any width, and moves no other key`, async ({
		page,
	}) => {
		for (const [id, key] of [
			[`goods-yard`, `f`],
			[`post-room`, `f`],
		] as const) {
			for (const width of [1440, 834, 700]) {
				await open(page, id, width)
				const keys = () =>
					page.locator(`command-bar bar-keys button`).evaluateAll((all) =>
						all
							.filter((each) => !/undo/.test(each.textContent ?? ``))
							.map((each) => {
								const { x, y } = each.getBoundingClientRect()
								return [Math.round(x), Math.round(y)]
							}),
					)
				const before = await keys()
				await page.keyboard.press(key)
				await expect(undoOf(page)).toHaveCount(1)
				// Where there is room for them all, none has moved.
				if (width === 1440) expect(await keys()).toEqual(before)
				// What has no room is on a line under the bar, out of sight.
				const undo = await undoOf(page).boundingBox()
				expect(Math.round(undo?.y ?? 0), `${id} at ${width}`).toBe(
					before.at(-1)?.[1],
				)
			}
		}
	})

	test(`on a phone undo is on the list's bar`, async ({ page }) => {
		for (const id of [`dispatch`, `goods-yard`]) {
			await open(page, id, 390, 844)
			await expect(
				page.locator(`bar-acts`).getByRole(`button`, { name: `undo` }),
			).toBeVisible()
		}
	})
})

test(`a search that finds no letter does not say that all are dealt with`, async ({
	page,
}) => {
	await open(page, `post-room`, 1440)
	const list = page.locator(`post-list`)
	await page.keyboard.press(`/`)
	await page.keyboard.type(`zzzz`)
	await expect(list).toContainText(`No matches`)
	await expect(list).not.toContainText(`dealt with`)
})

test.describe(`goods yard`, () => {
	test(`a key said on an open order is done to that order, and is not said while it would be done to others`, async ({
		page,
	}) => {
		await open(page, `goods-yard`, 1440)
		const rows = page.locator(`ledger-table [data-id]`)
		const ship = page.locator(`record-sheet button`).first()
		await rows.nth(0).click()
		await expect(ship).toHaveText(/f\s*ship it/)
		// The pointer wanders over another order, and the key is still this one's.
		await rows.nth(2).hover()
		await page.keyboard.press(`f`)
		await expect(rows.nth(0)).toContainText(`shipped`)
		await expect(rows.nth(2)).toContainText(`ordered`)
		await rows.nth(2).click({ modifiers: [`Shift`] })
		await expect(ship.locator(`kbd`)).toHaveCount(0)
		await page.keyboard.press(`f`)
		await expect(rows.nth(2)).toContainText(`shipped`)
		await expect(rows.nth(0)).toContainText(`shipped`)
		await expect(ship.locator(`kbd`)).toHaveText(`f`)
	})

	test(`a price and a stock are kept as they were typed`, async ({ page }) => {
		await open(page, `goods-yard`, 1440)
		await page.keyboard.press(`e`)
		await page.locator(`ledger-table li[data-id]`).nth(0).click()
		for (const [name, typed, shown] of [
			[`price`, `152.99`, `152.99`],
			[`in stock`, `1390`, `1390`],
			[`in stock`, `-4`, `0`],
		] as const) {
			const box = page.locator(`input[aria-label="${name}"]`)
			await box.focus()
			await box.fill(typed)
			await box.blur()
			await expect(box).toHaveValue(shown)
		}
		const price = page.locator(`input[aria-label="price"]`)
		await price.focus()
		await page.keyboard.press(`ArrowUp`)
		await expect(price).toHaveValue(`153.50`)
	})

	test(`each book keeps its own filters and cursor`, async ({ page }) => {
		await open(page, `goods-yard`, 1440)
		await page.getByRole(`button`, { name: `state: any` }).click()
		await page.getByRole(`menuitem`, { name: `shipped` }).click()
		// The menu has the keys until it has folded away.
		await expect(page.locator(`dialog[open]`)).toHaveCount(0)
		for (const state of await page
			.locator(`ledger-table li[data-id] > span:nth-child(5)`)
			.allTextContents()) {
			expect(state).toBe(`shipped`)
		}
		await page.keyboard.press(`j`)
		const cursor = await page
			.locator(`ledger-table li[data-cursor]`)
			.getAttribute(`data-id`)
		await page.keyboard.press(`e`)
		await expect(page.getByRole(`button`, { name: `kind: any` })).toBeVisible()
		await page.keyboard.press(`q`)
		await expect(
			page.getByRole(`button`, { name: `state: shipped` }),
		).toBeVisible()
		await expect(page.locator(`ledger-table li[data-cursor]`)).toHaveAttribute(
			`data-id`,
			cursor ?? ``,
		)
	})

	test(`the cursor stays on something in view when a filter or words hide its row`, async ({
		page,
	}) => {
		await open(page, `goods-yard`, 1440)
		const rows = page.locator(`ledger-table li[data-id]`)
		const cursor = page.locator(`ledger-table li[data-cursor]`)
		await page.keyboard.press(`j`)
		await page.getByRole(`button`, { name: `state: any` }).click()
		await page.getByRole(`menuitem`, { name: `cancelled` }).click()
		await expect(page.locator(`dialog[open]`)).toHaveCount(0)
		await expect(cursor).toHaveCount(1)
		const last = (await rows.last().getAttribute(`data-id`)) ?? ``
		await page.keyboard.press(`/`)
		await page.keyboard.type(last)
		await page.keyboard.press(`Enter`)
		await expect(cursor).toHaveAttribute(`data-id`, last)
		await expect(page.locator(`bar-said`)).toContainText(`“${last}”`)
	})

	test(`f sends the picked orders forward, and t sets their state from the bar`, async ({
		page,
	}) => {
		await open(page, `goods-yard`, 1440)
		const state = (id: string) =>
			page.locator(`ledger-table li[data-id="${id}"] > span:nth-child(5)`)
		const first = await page
			.locator(`ledger-table li[data-id]`)
			.nth(0)
			.getAttribute(`data-id`)
		const second = await page
			.locator(`ledger-table li[data-id]`)
			.nth(1)
			.getAttribute(`data-id`)
		await expect(state(first ?? ``)).toHaveText(`ordered`)
		await page.keyboard.press(`v`)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`v`)
		await page.keyboard.press(`f`)
		await expect(state(first ?? ``)).toHaveText(`shipped`)
		await expect(state(second ?? ``)).toHaveText(`shipped`)
		await page.keyboard.press(`t`)
		await page
			.locator(`bar-choice`)
			.getByRole(`button`, { name: `cancelled` })
			.click()
		await expect(state(second ?? ``)).toHaveText(`cancelled`)
	})

	test(`a good is changed in the desk's form rows, and kept only when kept`, async ({
		page,
	}) => {
		await open(page, `goods-yard-stock`, 1440)
		await page.keyboard.press(`Enter`)
		const sheet = page.locator(`record-sheet`)
		await expect(sheet).toBeVisible()
		const name = sheet.getByRole(`textbox`, { name: `name` })
		await name.fill(`Night mail to the north, large print`)
		const row = page.locator(`ledger-table li[data-id]`).nth(0)
		await expect(row).toContainText(`Night mail to the north, print`)
		await sheet.getByRole(`button`, { name: `keep` }).click()
		await expect(row).toContainText(`Night mail to the north, large print`)
	})

	test(`reviews are let through and turned away from their sheet`, async ({
		page,
	}) => {
		await open(page, `goods-yard`, 1440)
		await page
			.locator(`desk-frame > frame-head nav > button`)
			.filter({ hasText: `reviews` })
			.click()
		await page.getByRole(`button`, { name: `state: any` }).click()
		await page.getByRole(`menuitem`, { name: `waiting` }).click()
		const before = await page.locator(`ledger-table li[data-id]`).count()
		await page.keyboard.press(`Enter`)
		await page
			.locator(`record-sheet`)
			.getByRole(`button`, { name: /turn away/ })
			.click()
		await expect(page.locator(`ledger-table li[data-id]`)).toHaveCount(
			before - 1,
		)
		expect(await runsOver(page)).toBe(false)
	})
})

test(`red and yellow can be read on the cursor's row as on any other`, async ({
	page,
}) => {
	await open(page, `dispatch`, 1440)
	const late = page
		.locator(`dispatch-row[data-tint="pest"]`, {
			has: page.locator(`[data-late]`),
		})
		.first()
	const contrast = () =>
		late.evaluate((row) => {
			const brush = document
				.createElement(`canvas`)
				.getContext(`2d`, { willReadFrequently: true })!
			const lightness = (...layers: string[]): number => {
				brush.clearRect(0, 0, 1, 1)
				for (const layer of layers) {
					brush.fillStyle = layer
					brush.fillRect(0, 0, 1, 1)
				}
				const [r = 0, g = 0, b = 0] = [...brush.getImageData(0, 0, 1, 1).data]
					.map((each) => each / 255)
					.map((each) =>
						each <= 0.04045 ? each / 12.92 : ((each + 0.055) / 1.055) ** 2.4,
					)
				return 0.2126 * r + 0.7152 * g + 0.0722 * b
			}
			const time = getComputedStyle(row.querySelector(`[data-late]`)!)
			const token = (name: string) =>
				getComputedStyle(document.documentElement).getPropertyValue(name)
			// The page, the row's own ground, and the tint that lies over both.
			const ground = [
				token(`--bg-color`),
				getComputedStyle(row).backgroundColor,
				token(`--color-pest-faint`),
			]
			const [dark = 0, light = 0] = [
				lightness(time.color),
				lightness(...ground),
			].sort((a, b) => a - b)
			return (light + 0.05) / (dark + 0.05)
		})
	expect(await contrast()).toBeGreaterThanOrEqual(4.45)
	// The first event of a pointer has not moved, and the list waits for one that has.
	await page.locator(`dispatch-row`).nth(4).hover()
	await late.hover()
	await expect(late).toHaveAttribute(`data-cursor`, ``)
	expect(await contrast()).toBeGreaterThanOrEqual(4.45)
})

test(`a danger or a pest tints the whole of what has it, and danger wins`, async ({
	page,
}) => {
	const tintOf = (row: Locator) =>
		row.evaluate((each) => {
			const image = getComputedStyle(each).backgroundImage
			for (const name of [`danger`, `pest`]) {
				const probe = document.createElement(`i`)
				probe.style.backgroundImage = `linear-gradient(var(--color-${name}-faint), var(--color-${name}-faint))`
				each.ownerDocument.body.append(probe)
				const same = getComputedStyle(probe).backgroundImage === image
				probe.remove()
				if (same) return name
			}
			return image
		})
	await open(page, `dispatch`, 1440)
	const rows = page.locator(`dispatch-row:not([data-done])`)
	const late = page.locator(`[data-late]`)
	const urgent = page.locator(`[data-mark="alarm"]`)
	expect(await tintOf(rows.filter({ has: urgent }).first())).toBe(`danger`)
	const both = rows.filter({ has: urgent }).filter({ has: late })
	if ((await both.count()) > 0)
		expect(await tintOf(both.first())).toBe(`danger`)
	const nagging = rows.filter({ has: late }).filter({ hasNot: urgent })
	expect(await tintOf(nagging.first())).toBe(`pest`)
	const calm = rows.filter({ hasNot: late }).filter({ hasNot: urgent })
	expect(await tintOf(calm.first())).toBe(`none`)
})

test.describe(`ridership`, () => {
	test(`a breakdown's row narrows the whole report, and a second press lets it go`, async ({
		page,
	}) => {
		await open(page, `ridership`, 1440)
		const journeys = page.locator(`ride-figures > button`).first().locator(`b`)
		const all = await journeys.textContent()
		await page
			.locator(`ride-breakdown button`)
			.filter({ hasText: `Night mail` })
			.click()
		await expect(journeys).not.toHaveText(all ?? ``)
		await expect(
			page.getByRole(`button`, { name: `line: Night mail` }),
		).toBeVisible()
		const lines = page.locator(`ride-breakdown`).first().locator(`button`)
		await expect(lines).toHaveCount(1)
		await lines.first().click()
		await expect(journeys).toHaveText(all ?? ``)
		await expect(lines).toHaveCount(7)
	})

	test(`the figures choose the chart, and the keys read along it`, async ({
		page,
	}) => {
		await open(page, `ridership`, 1440)
		const said = page.locator(`ride-chart > p`)
		await page.keyboard.press(`4`)
		await expect(page.locator(`ride-figures > button`).nth(3)).toHaveAttribute(
			`aria-pressed`,
			`true`,
		)
		await page.keyboard.press(`h`)
		await expect(said).toHaveText(/^18 dec: \d+\.\d%, against \d+\.\d%$/)
		await page.keyboard.press(`h`)
		await expect(said).toHaveText(/^17 dec:/)
		await expect(page.locator(`chart-reading`)).toBeVisible()
		await page.keyboard.press(`Escape`)
		await expect(page.locator(`chart-reading`)).toHaveCount(0)
	})

	test(`today is compared with the same hours, and labelled across the whole day`, async ({
		page,
	}) => {
		await open(page, `ridership`, 1440)
		await page.keyboard.press(`q`)
		await page.keyboard.press(`q`)
		await expect(page.locator(`chart-labels > small`).last()).toHaveText(
			`23:00`,
		)
		const change = await page
			.locator(`ride-figures > button`)
			.first()
			.locator(`> span`)
			.textContent()
		expect(
			Math.abs(Number.parseInt((change ?? ``).replace(`−`, `-`), 10)),
		).toBeLessThan(25)
	})

	test(`a report on its way is faint, holds its place, and cannot be pressed`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1440, height: 900 })
		await page.goto(story(`ridership-slow`))
		const figure = page.locator(`ride-figures > button > b`).first()
		const rows = page.locator(`ride-breakdown`).first().locator(`button`)
		const tops = () =>
			page
				.locator(`ride-figures, chart-plot, ride-breakdown > ol`)
				.evaluateAll((all) => all.map((each) => each.getBoundingClientRect().y))
		// The report is two seconds away. All of this is read in one look, for a
		// slow machine may take longer than that over one thing after another.
		const waiting = await page.waitForFunction(() => {
			const busy = document.querySelectorAll(`[aria-busy]`).length
			const first = document.querySelector(`ride-figures > button > b`)
			const row = document.querySelector<HTMLButtonElement>(
				`ride-breakdown button`,
			)
			if (!busy || !first || !row || document.fonts.status !== `loaded`)
				return null
			return {
				busy,
				figure: first.textContent,
				hidden: first
					.querySelector(`loading-text`)
					?.getAttribute(`aria-hidden`),
				disabled: row.disabled,
				// What is faint says so by itself: there is no loader as well.
				loaders: document.querySelectorAll(`progress, [role="progressbar"]`)
					.length,
				tops: [
					...document.querySelectorAll(
						`ride-figures, chart-plot, ride-breakdown > ol`,
					),
				].map((each) => each.getBoundingClientRect().y),
			}
		})
		const { tops: before, ...seen } = (await waiting.jsonValue()) ?? {
			tops: [],
		}
		expect(seen).toEqual({
			busy: 1,
			figure: `0`,
			hidden: `true`,
			disabled: true,
			loaders: 0,
		})
		await expect(rows.first()).not.toBeDisabled()
		await expect(figure).not.toHaveText(`0`)
		await expect(page.locator(`[aria-busy]`)).toHaveCount(0)
		await expect(page.locator(`[data-loading]`)).toHaveCount(0)
		expect(await tops()).toEqual(before)
		// Asked for another range, the last one stays, faint and real.
		await page.locator(`desk-frame`).focus()
		const last = await figure.textContent()
		await page.keyboard.press(`e`)
		await expect(figure.locator(`[data-loading="faint"]`)).toHaveText(
			last ?? ``,
		)
		await expect(rows.first()).not.toBeDisabled()
		await expect(figure).not.toHaveText(last ?? ``)
	})

	test(`the breakdowns are whole columns, three, two or one`, async ({
		page,
	}) => {
		for (const [width, columns] of [
			[1440, 3],
			[834, 2],
			[390, 1],
		] as const) {
			await open(page, `ridership`, width)
			const tops = await page
				.locator(`ride-breakdown`)
				.evaluateAll((all) =>
					all.map((each) => Math.round(each.getBoundingClientRect().top)),
				)
			expect(tops.filter((top) => top === tops[0]).length).toBe(columns)
			// Nothing in the report lies over anything else.
			const chart = await page.locator(`ride-chart`).boundingBox()
			const first = await page.locator(`ride-breakdown`).first().boundingBox()
			expect((chart?.y ?? 0) + (chart?.height ?? 0)).toBeLessThanOrEqual(
				(first?.y ?? 0) + 1,
			)
			expect(await runsOver(page)).toBe(false)
		}
	})
})

test.describe(`post room`, () => {
	test(`done with one letter, the next opens; and z takes it back`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		const heading = page.locator(`post-letter > h2`)
		await expect(heading).toHaveText(`Winter timetable: the last changes`)
		await page.keyboard.press(`f`)
		await expect(heading).toHaveText(`Lift at Northfield out again`)
		await expect(page.locator(`bar-said`)).toContainText(`done`)
		await expect(page.locator(`post-list li`)).toHaveCount(20)
		await page.keyboard.press(`z`)
		await expect(page.locator(`post-list li`)).toHaveCount(21)
		// With Shift it is done again, and never undone further.
		await page.keyboard.press(`Shift+Z`)
		await expect(page.locator(`post-list li`)).toHaveCount(20)
		await page.keyboard.press(`Shift+Z`)
		await expect(page.locator(`post-list li`)).toHaveCount(20)
		await page.keyboard.press(`z`)
		await expect(page.locator(`post-list li`)).toHaveCount(21)
		// The button says its key, too: f done.
		await page
			.locator(`post-letter footer button`)
			.filter({ hasText: `done` })
			.click()
		await page.keyboard.press(`[`)
		await expect(page.locator(`post-list li`).first()).toContainText(
			`Lift at Northfield`,
		)
	})

	test(`a letter put off waits in later, with when it comes back`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		await page.keyboard.press(`b`)
		const choice = page.getByRole(`group`, { name: `back in the box` })
		await expect(choice).toBeVisible()
		await page.keyboard.press(`2`)
		await expect(choice).toHaveCount(0)
		await page.keyboard.press(`]`)
		await page.keyboard.press(`]`)
		await expect(
			page.locator(`desk-frame nav button[aria-current="true"]`),
		).toHaveText(`later`)
		const first = page.locator(`post-list li`).first()
		await expect(first).toContainText(`Winter timetable`)
		await expect(first.locator(`time`)).toHaveText(`tomorrow`)
	})

	test(`an answer is written under the letter and sent with ctrl and enter`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		await page.keyboard.press(`r`)
		const field = page.getByRole(`textbox`, { name: `answer` })
		await expect(field).toBeFocused()
		await page.keyboard.type(`Thursday works.`)
		// Typing is not taken for keys: the letter is still open, still the same.
		await expect(page.locator(`post-letter > h2`)).toHaveText(
			`Winter timetable: the last changes`,
		)
		await page.keyboard.press(`Control+Enter`)
		await expect(page.locator(`bar-said`)).toContainText(`sent`)
		await expect(page.locator(`post-letter > h2`)).toHaveText(
			`Lift at Northfield out again`,
		)
	})

	test(`an answer left half written waits with its letter`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		const field = page.getByRole(`textbox`, { name: `answer` })
		await page.keyboard.press(`r`)
		await page.keyboard.type(`Thursday works`)
		await page.keyboard.press(`Escape`)
		await expect(field).toHaveCount(0)
		await expect(page.locator(`bar-said`)).toContainText(
			`answer to Ana Ferreira begun`,
		)
		// Another letter has its own, and this one goes on where it was left.
		await page.keyboard.press(`j`)
		await page.keyboard.press(`r`)
		await expect(field).toHaveValue(``)
		await page.keyboard.press(`Escape`)
		await page.keyboard.press(`k`)
		await page
			.locator(`post-letter footer button`)
			.filter({ hasText: `keep writing` })
			.click()
		await expect(field).toBeFocused()
		await page.keyboard.type(` for me.`)
		await expect(field).toHaveValue(`Thursday works for me.`)
	})

	test(`find narrows the box to a name or words`, async ({ page }) => {
		await open(page, `post-room`, 1440)
		await page.keyboard.press(`Escape`)
		await page.keyboard.press(`/`)
		await page.keyboard.type(`lift`)
		await page.keyboard.press(`Enter`)
		const rows = page.locator(`post-list li`)
		await expect(rows.first()).toContainText(`Lift at Northfield`)
		for (const text of await rows.allTextContents())
			expect(text.toLowerCase()).toContain(`lift`)
	})

	test(`on a phone the box and the letter take turns, and nothing runs over`, async ({
		page,
	}) => {
		await open(page, `post-room`, 390, 844)
		await expect(page.locator(`post-letter`)).toBeVisible()
		await expect(page.locator(`post-list`)).toBeHidden()
		await page.getByRole(`button`, { name: `back to the box` }).click()
		await expect(page.locator(`post-list`)).toBeVisible()
		await expect(page.locator(`post-letter`)).toHaveCount(0)
		expect(await runsOver(page)).toBe(false)
		for (const width of [834, 1440]) {
			await open(page, `post-room`, width)
			await expect(page.locator(`post-list`)).toBeVisible()
			await expect(page.locator(`post-letter`)).toBeVisible()
			const person = page.locator(`post-person`)
			// Who it is from takes a column only where there is room for three.
			if (width === 1440) await expect(person).toBeVisible()
			else await expect(person).toBeHidden()
			expect(await runsOver(page)).toBe(false)
		}
	})
})

test.describe(`commands`, () => {
	test(`the palette finds a command by name, says its key, and does it`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		await page.keyboard.press(`\``)
		const said = page.getByRole(`combobox`, { name: `Say what to do` })
		await expect(said).toBeFocused()
		await page.keyboard.type(`trash`)
		const first = page.locator(`command-palette li`).first()
		await expect(first).toContainText(`throw it out`)
		await expect(first.locator(`kbd`)).toHaveText(`x`)
		await page.keyboard.press(`Enter`)
		await expect(page.locator(`command-palette`)).toHaveCount(0)
		await expect(page.locator(`bar-said`)).toContainText(`thrown out`)
		await expect(page.locator(`desk-frame`)).toBeFocused()
	})

	test(`what is taken stays a moment where it was, and all the rest goes at once`, async ({
		page,
	}) => {
		for (const by of [`key`, `press`] as const) {
			await open(page, `post-room`, 1440)
			await page.keyboard.press(`\``)
			await page.keyboard.type(`the`)
			const palette = page.locator(`command-palette`)
			const taken = palette.locator(`li:not([aria-disabled])`).nth(1)
			// The pane has arrived, so the row is where it will be taken.
			await palette.evaluate(async (pane) => {
				await Promise.all(pane.getAnimations().map((each) => each.finished))
			})
			const at = await taken.evaluate((row) =>
				[...(row.parentElement?.children ?? [])].indexOf(row),
			)
			expect(at).toBeGreaterThan(0)
			// Noted in the page, as soon as it is taken: it is gone too soon to ask.
			await palette.evaluate((pane, index) => {
				const row = pane.querySelectorAll(`ol > li`)[index]!
				const before = row.getBoundingClientRect()
				const seen = (element: Element): boolean =>
					getComputedStyle(element).visibility === `visible`
				new MutationObserver((_, watch) => {
					if (!pane.hasAttribute(`data-taken`)) return
					watch.disconnect()
					const now = row.getBoundingClientRect()
					const parts = [pane, ...pane.querySelectorAll(`label, ol > li`)]
					document.body.dataset[`left`] = JSON.stringify({
						seen: parts.filter(seen).map((each) => each === row),
						moved: Math.hypot(now.x - before.x, now.y - before.y),
						ground: getComputedStyle(row).backgroundColor,
						lasts: pane
							.getAnimations()
							.map((each) => each.effect?.getTiming().duration),
					})
				}).observe(pane, { attributes: true })
			}, at)
			// The page may still be fading to the palette of the hour.
			const ink = await page.evaluate(async () => {
				await Promise.allSettled(
					document.documentElement.getAnimations().map((each) => each.finished),
				)
				return getComputedStyle(document.body).color
			})
			if (by === `press`) {
				// It is in ink from the press, before it is let go.
				await taken.hover()
				await page.mouse.down()
				await expect(taken).toHaveCSS(`background-color`, ink)
				await page.mouse.up()
			} else {
				for (let step = 0; step < at; step++) {
					await page.keyboard.press(`ArrowDown`)
				}
				await page.keyboard.press(`Enter`)
			}
			await expect(palette).toHaveCount(0)
			// One thing is still seen, the row taken, in ink, and it has not moved.
			expect(
				await page.evaluate(() => document.body.dataset[`left`] ?? ``),
			).toBe(
				JSON.stringify({ seen: [true], moved: 0, ground: ink, lasts: [100] }),
			)
		}
	})

	test(`what cannot be done now says why, and does nothing`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		await page.keyboard.press(`\``)
		await page.keyboard.type(`open the letter`)
		const first = page.locator(`command-palette li`).first()
		await expect(first).toHaveAttribute(`aria-disabled`, `true`)
		await expect(first.locator(`small`)).toHaveText(`it is open`)
		await page.keyboard.press(`Enter`)
		await expect(page.locator(`command-palette`)).toBeVisible()
		await page.keyboard.press(`Escape`)
		await expect(page.locator(`command-palette`)).toHaveCount(0)
	})

	test(`a command pinned to a figure is on the bar, and the figure does it`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		await page.evaluate(() => {
			localStorage.clear()
		})
		await page.reload()
		await page.locator(`desk-frame`).focus()
		await page.keyboard.press(`\``)
		await page.keyboard.type(`star it`)
		await page.keyboard.press(`Control+Enter`)
		await expect(
			page.locator(`command-palette palette-pad button`),
		).toHaveCount(10)
		await page.keyboard.press(`3`)
		await page.keyboard.press(`Escape`)
		const slot = page.locator(`bar-hotbar button`)
		await expect(slot).toHaveText(`3`)
		await expect(slot).toHaveAccessibleName(`star it`)
		const letter = page.locator(`post-list li[aria-selected="true"]`)
		await expect(letter).not.toHaveAttribute(`data-starred`, ``)
		await page.keyboard.press(`3`)
		await expect(letter).toHaveAttribute(`data-starred`, ``)
		// Kept between visits; taken off with the other button.
		await page.reload()
		await expect(page.locator(`bar-hotbar button`)).toHaveText(`3`)
		await page.locator(`bar-hotbar button`).click({ button: `right` })
		await expect(page.locator(`bar-hotbar button`)).toHaveCount(0)
		await page.evaluate(() => {
			localStorage.clear()
		})
	})

	test(`the keys that mean one thing everywhere mean it in every template`, async ({
		page,
	}) => {
		for (const id of [
			`signal-box-still`,
			`dispatch`,
			`goods-yard`,
			`ridership`,
			`post-room`,
		]) {
			await open(page, id, 1440)
			const views = page.locator(`desk-frame nav button`)
			const current = page.locator(`desk-frame nav button[aria-current="true"]`)
			const names = await views.allTextContents()
			const at = names.indexOf((await current.textContent()) ?? ``)
			await page.keyboard.press(`e`)
			await expect(current).toHaveText(names[(at + 1) % names.length] ?? ``)
			// A list never turns up without its cursor.
			if (id !== `ridership`)
				await expect(page.locator(`frame-body [data-cursor]`)).toHaveCount(1)
			await page.keyboard.press(`q`)
			await expect(current).toHaveText(names[at] ?? ``)
			// Plain p opens the palette, and Escape puts it away.
			await page.keyboard.press(`p`)
			await expect(page.locator(`command-palette`)).toBeVisible()
			await page.keyboard.press(`Escape`)
			await expect(page.locator(`command-palette`)).toHaveCount(0)
		}
	})

	test(`the view in front is the first header, and past the last is the first`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		const left = async (name: string): Promise<number> =>
			(
				await page
					.locator(`desk-frame nav button`)
					.filter({ hasText: name })
					.boundingBox()
			)?.x ?? 0
		const front = await left(`important`)
		await page
			.locator(`desk-frame nav button`)
			.filter({ hasText: `later` })
			.click()
		await page.waitForTimeout(700)
		expect(Math.abs((await left(`later`)) - front)).toBeLessThan(2)
		expect(await left(`done`)).toBeGreaterThan(front)
		expect(await left(`important`)).toBeGreaterThan(await left(`done`))
	})

	test(`on a phone a swipe turns the view`, async ({ page }) => {
		await open(page, `dispatch`, 390, 844)
		const current = page.locator(`desk-frame nav button[aria-current="true"]`)
		await expect(current).toHaveText(`open`)
		await page.mouse.move(320, 400)
		await page.mouse.down()
		await page.mouse.move(240, 404, { steps: 4 })
		await page.mouse.move(90, 404, { steps: 6 })
		await page.mouse.up()
		await expect(current).toHaveText(`mine`)
	})

	test(`a hint on the bar is a button for what its key does`, async ({
		page,
	}) => {
		await open(page, `dispatch`, 1440)
		const bar = page.locator(`bar-keys`)
		await bar.getByRole(`button`, { name: `turn to the next view` }).click()
		await expect(
			page.locator(`desk-frame nav button[aria-current="true"]`),
		).toHaveText(`mine`)
		await bar.getByRole(`button`, { name: `show a board` }).click()
		await expect(page.locator(`dispatch-board`)).toBeVisible()
		await bar.getByRole(`button`, { name: `say what to do` }).click()
		await expect(page.locator(`command-palette`)).toBeVisible()
	})

	test(`the palette hangs in the middle near the top, and on a phone stands at the bottom`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		await page.keyboard.press(`\``)
		await page.waitForTimeout(500)
		const wide = await page.locator(`command-palette`).boundingBox()
		expect(Math.round(wide?.width ?? 0)).toBe(560)
		expect(
			Math.abs((wide?.x ?? 0) + (wide?.width ?? 0) / 2 - 720),
		).toBeLessThan(2)
		expect(wide?.y ?? 900).toBeLessThan(200)
		await open(page, `post-room`, 390, 844)
		await page.getByRole(`button`, { name: `say what to do` }).click()
		await page.waitForTimeout(500)
		const phone = await page.locator(`command-palette`).boundingBox()
		expect(phone?.y ?? 0).toBeGreaterThanOrEqual(421)
		expect(Math.round((phone?.y ?? 0) + (phone?.height ?? 0))).toBe(844)
	})

	test(`on a phone nothing to press is in the top half but the views and the content`, async ({
		page,
	}) => {
		for (const id of [
			`signal-box-still`,
			`dispatch`,
			`goods-yard`,
			`post-room`,
			`ridership`,
		]) {
			await open(page, id, 390, 844)
			const high = await page.evaluate(() =>
				[...document.querySelectorAll(`desk-frame button`)]
					.filter((button) => button.closest(`nav`) === null)
					.map((button) => button.getBoundingClientRect())
					.filter((box) => box.width > 0 && box.top < innerHeight / 2)
					.map((box) => Math.round(box.top)),
			)
			expect(high.length).toBe(0)
		}
	})

	test(`a template's own figures are pinned until a person pins theirs`, async ({
		page,
	}) => {
		await open(page, `ridership`, 1440)
		const pins = page.locator(`bar-hotbar button`)
		await expect(pins).toHaveText([`1`, `2`, `3`, `4`])
		await expect(pins.nth(0)).toHaveAccessibleName(`chart journeys`)
		await expect(pins.nth(3)).toHaveAccessibleName(`chart on time`)
		// They are lengths of the bar, which is no taller for having them.
		const bar = await page.locator(`command-bar`).boundingBox()
		const pin = await pins.nth(0).boundingBox()
		expect(pin?.height).toBe(bar?.height)
		expect(Math.round(bar?.height ?? 0)).toBe(35)
		await page.keyboard.press(`2`)
		await expect(page.locator(`bar-hotbar button`).nth(1)).toHaveAttribute(
			`aria-pressed`,
			`true`,
		)
	})

	test(`ten more slots stand on the bar while Shift is held`, async ({
		page,
	}) => {
		await open(page, `ridership`, 1440)
		await page.evaluate(() => {
			localStorage.clear()
		})
		await page.reload()
		await page.locator(`desk-frame`).focus()
		const row = page.locator(`shift-hotbar`)
		const slots = row.locator(`button`)
		const current = page.locator(`desk-frame nav button[aria-current="true"]`)
		await expect(slots.first()).toBeHidden()
		await page.keyboard.down(`Shift`)
		await expect(slots.last()).toBeVisible()
		await expect(slots).toHaveCount(10)
		await page.waitForTimeout(250)
		const bar = await page.locator(`command-bar`).boundingBox()
		const box = await row.boundingBox()
		expect(
			Math.abs((box?.y ?? 0) + (box?.height ?? 0) - (bar?.y ?? 0)),
		).toBeLessThan(1)
		// After what is in view, and from where the tiles under it begin.
		const said = await page.locator(`bar-said`).boundingBox()
		const pins = await page.locator(`bar-hotbar`).boundingBox()
		expect(box?.x).toBe(pins?.x)
		expect(box?.x ?? 0).toBeGreaterThan((said?.x ?? 0) + (said?.width ?? 0))
		const before = (await current.textContent()) ?? ``
		await page.keyboard.press(`Digit2`)
		await expect(current).not.toHaveText(before)
		await page.keyboard.up(`Shift`)
		await expect(slots.first()).toBeHidden()
		await expect(slots.last()).toBeHidden()
		// Typing is not asking for it.
		await page.keyboard.press(`p`)
		await page.keyboard.down(`Shift`)
		await page.waitForTimeout(150)
		await expect(slots.first()).toBeHidden()
		// In the pad, Shift is the other ten, and a figure pins to one of them.
		await page.keyboard.up(`Shift`)
		await page.keyboard.type(`compar`)
		await page.keyboard.press(`Control+Enter`)
		await page.keyboard.down(`Shift`)
		await expect(
			page.getByRole(`button`, { name: `shift 1: a shorter range` }),
		).toBeVisible()
		await page.keyboard.press(`Digit9`)
		await page.keyboard.up(`Shift`)
		await page.keyboard.press(`Escape`)
		await page.keyboard.down(`Shift`)
		await expect(slots.nth(8)).toHaveAccessibleName(`stop comparing`)
		await page.keyboard.up(`Shift`)
		await page.evaluate(() => {
			localStorage.clear()
		})
	})

	test(`on a phone the last icon on the bar opens the palette`, async ({
		page,
	}) => {
		await open(page, `post-room`, 390, 844)
		await page.getByRole(`button`, { name: `say what to do` }).click()
		await expect(page.locator(`command-palette`)).toBeVisible()
		await expect(page.locator(`command-palette li > kbd`).first()).toBeHidden()
		expect(await runsOver(page)).toBe(false)
	})
})
