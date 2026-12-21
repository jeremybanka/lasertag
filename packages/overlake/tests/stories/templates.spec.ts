// cspell:ignore Northfield edone eview
import type { Page } from "@playwright/test"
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
	await page.locator(`template-frame`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	await page.locator(`template-frame`).focus()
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
		const detail = page.locator(`signal-detail`)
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
		await expect(page.locator(`signal-detail`)).toBeVisible()
		await expect(page.locator(`signal-list`)).toBeHidden()
		await page.getByRole(`button`, { name: `back to the log` }).click()
		await expect(page.locator(`signal-list`)).toBeVisible()
		expect(await runsOver(page)).toBe(false)
	})

	test(`a saved view keeps its own filters, and the log follows them`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const views = page.locator(`template-frame > header > nav > button`)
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
		const before = await rows.count()
		await page.keyboard.press(`/`)
		const query = page.getByRole(`textbox`, { name: `query` })
		await expect(query).toBeFocused()
		await query.fill(`host:billing status:2xx`)
		const narrowed = await rows.count()
		expect(narrowed).toBeLessThan(before)
		for (const host of await page
			.locator(`signal-row > span[data-of="host"]`)
			.allTextContents()) {
			expect(host).toBe(`billing`)
		}
		await page.keyboard.press(`Escape`)
		await expect(rows).toHaveCount(before)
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

	test(`live, what arrives while the reader is scrolled away is counted, not pushed in front of them`, async ({
		page,
	}) => {
		await open(page, `signal-box`, 1440)
		const list = page.locator(`signal-list > ol`)
		// As a reader scrolls: the list hears it on the next frame.
		await list.evaluate(async (element) => {
			element.scrollTop = 600
			await new Promise((done) =>
				requestAnimationFrame(() => requestAnimationFrame(done)),
			)
		})
		const reading = page.locator(`signal-row`).nth(30)
		const id = await reading.getAttribute(`data-id`)
		const top = (await reading.boundingBox())?.y ?? 0
		const counted = page.locator(`signal-list > button`)
		await expect(counted).toBeVisible({ timeout: 8000 })
		await expect(counted).toHaveText(/new request/)
		// The row being read has not moved.
		const still = page.locator(`signal-row[data-id="${id}"]`)
		expect(Math.abs(((await still.boundingBox())?.y ?? 0) - top)).toBeLessThan(
			2,
		)
		await counted.click()
		await expect(counted).toHaveCount(0)
	})
})

test.describe(`dispatch`, () => {
	test(`x selects, and a field set from the bar changes every selected issue`, async ({
		page,
	}) => {
		await open(page, `dispatch`, 1440)
		const rows = page.locator(`dispatch-row`)
		await page.keyboard.press(`x`)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`x`)
		await expect(
			page.locator(`dispatch-row[aria-selected="true"]`),
		).toHaveCount(2)
		const ids = await page
			.locator(`dispatch-row[aria-selected="true"]`)
			.evaluateAll((all) => all.map((row) => row.getAttribute(`data-id`)))
		await page.keyboard.press(`s`)
		const choice = page.locator(`frame-choice`)
		await expect(choice).toBeVisible()
		await expect(choice.locator(`small`)).toHaveText(/2 issues/i)
		// The choice stands on the bar, and leaves the rows it is for in view.
		const bar = await page.locator(`template-frame > footer`).boundingBox()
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
			.locator(`template-frame > header > nav > button`)
			.filter({ hasText: `all` })
			.click()
		for (const id of ids) {
			await expect(page.locator(`dispatch-row[data-id="${id}"]`)).toBeVisible()
		}
		expect(await rows.count()).toBeGreaterThan(100)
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
		await expect(page.locator(`frame-count`)).toBeVisible()
		await page.getByRole(`button`, { name: `change the priority` }).click()
		const choice = page.locator(`frame-choice`)
		const box = await choice.boundingBox()
		const bar = await page.locator(`template-frame > footer`).boundingBox()
		expect(Math.round(box?.width ?? 0)).toBe(Math.round(bar?.width ?? 0))
		await choice.getByRole(`button`, { name: `urgent` }).click()
		await expect(
			page.locator(`dispatch-row`).nth(0).locator(`i`),
		).toHaveAttribute(`data-priority`, `urgent`)
	})
})

test.describe(`goods yard`, () => {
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

	test(`v moves the selected orders on, and s sets their state from the bar`, async ({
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
		await page.keyboard.press(`x`)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`x`)
		await page.keyboard.press(`v`)
		await expect(state(first ?? ``)).toHaveText(`shipped`)
		await expect(state(second ?? ``)).toHaveText(`shipped`)
		await page.keyboard.press(`s`)
		await page
			.locator(`frame-choice`)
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
			.locator(`template-frame > header > nav > button`)
			.filter({ hasText: `reviews` })
			.click()
		await page.getByRole(`button`, { name: `state: any` }).click()
		await page.getByRole(`menuitem`, { name: `waiting` }).click()
		const before = await page.locator(`ledger-table li[data-id]`).count()
		await page.keyboard.press(`Enter`)
		await page
			.locator(`record-sheet`)
			.getByRole(`button`, { name: /turn it away/ })
			.click()
		await expect(page.locator(`ledger-table li[data-id]`)).toHaveCount(
			before - 1,
		)
		expect(await runsOver(page)).toBe(false)
	})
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
			.locator(`span`)
			.textContent()
		expect(
			Math.abs(Number.parseInt((change ?? ``).replace(`−`, `-`), 10)),
		).toBeLessThan(25)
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
		await page.keyboard.press(`e`)
		await expect(heading).toHaveText(`Lift at Northfield out again`)
		await expect(page.locator(`frame-said`)).toContainText(`done`)
		await expect(page.locator(`post-list li`)).toHaveCount(20)
		await page.keyboard.press(`z`)
		await expect(page.locator(`post-list li`)).toHaveCount(21)
		// The button says its key, too: e done.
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
		await page.keyboard.press(`h`)
		const choice = page.getByRole(`group`, { name: `back in the box` })
		await expect(choice).toBeVisible()
		await page.keyboard.press(`2`)
		await expect(choice).toHaveCount(0)
		await page.keyboard.press(`]`)
		await page.keyboard.press(`]`)
		await expect(
			page.locator(`template-frame nav button[aria-current="true"]`),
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
		await expect(page.locator(`frame-said`)).toContainText(`sent`)
		await expect(page.locator(`post-letter > h2`)).toHaveText(
			`Lift at Northfield out again`,
		)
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
		const first = page.locator(`frame-palette li`).first()
		await expect(first).toContainText(`throw it out`)
		await expect(first.locator(`kbd`)).toHaveText(`#`)
		await page.keyboard.press(`Enter`)
		await expect(page.locator(`frame-palette`)).toHaveCount(0)
		await expect(page.locator(`frame-said`)).toContainText(`thrown out`)
		await expect(page.locator(`template-frame`)).toBeFocused()
	})

	test(`what cannot be done now says why, and does nothing`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		await page.keyboard.press(`\``)
		await page.keyboard.type(`open the letter`)
		const first = page.locator(`frame-palette li`).first()
		await expect(first).toHaveAttribute(`aria-disabled`, `true`)
		await expect(first.locator(`small`)).toHaveText(`it is open`)
		await page.keyboard.press(`Enter`)
		await expect(page.locator(`frame-palette`)).toBeVisible()
		await page.keyboard.press(`Escape`)
		await expect(page.locator(`frame-palette`)).toHaveCount(0)
	})

	test(`a command pinned to a figure is on the bar, and the figure does it`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		await page.evaluate(() => {
			localStorage.clear()
		})
		await page.reload()
		await page.locator(`template-frame`).focus()
		await page.keyboard.press(`\``)
		await page.keyboard.type(`star it`)
		await page.keyboard.press(`Control+Enter`)
		await expect(page.locator(`frame-palette li`)).toHaveCount(10)
		await page.keyboard.press(`3`)
		await page.keyboard.press(`Escape`)
		const slot = page.locator(`frame-hotbar button`)
		await expect(slot).toHaveText(`3star`)
		const letter = page.locator(`post-list li[aria-selected="true"]`)
		await expect(letter).not.toHaveAttribute(`data-starred`, ``)
		await page.keyboard.press(`3`)
		await expect(letter).toHaveAttribute(`data-starred`, ``)
		// Kept between visits; taken off with the other button.
		await page.reload()
		await expect(page.locator(`frame-hotbar button`)).toHaveText(`3star`)
		await page.locator(`frame-hotbar button`).click({ button: `right` })
		await expect(page.locator(`frame-hotbar button`)).toHaveCount(0)
		await page.evaluate(() => {
			localStorage.clear()
		})
	})

	test(`the frame's keys give way to the template's, and the hints follow`, async ({
		page,
	}) => {
		await open(page, `post-room`, 1440)
		await page.keyboard.press(`Escape`)
		const hints = page.locator(`frame-keys`)
		await expect(hints).toContainText(`edone`)
		await expect(hints).toContainText(`[ ]turn`)
		await page.keyboard.press(`]`)
		await expect(
			page.locator(`template-frame nav button[aria-current="true"]`),
		).toHaveText(`other`)
		await open(page, `signal-box-still`, 1440)
		await expect(page.locator(`frame-keys`)).toContainText(`q eview`)
	})

	test(`a template's own figures are pinned until a person pins theirs`, async ({
		page,
	}) => {
		await open(page, `ridership`, 1440)
		await expect(page.locator(`frame-hotbar button`)).toHaveText([
			`1journeys`,
			`2riders`,
			`3minutes`,
			`4on time`,
		])
		await page.keyboard.press(`2`)
		await expect(page.locator(`frame-hotbar button`).nth(1)).toHaveAttribute(
			`aria-pressed`,
			`true`,
		)
	})

	test(`on a phone the last icon on the bar opens the palette`, async ({
		page,
	}) => {
		await open(page, `post-room`, 390, 844)
		await page.getByRole(`button`, { name: `say what to do` }).click()
		await expect(page.locator(`frame-palette`)).toBeVisible()
		await expect(page.locator(`frame-palette li kbd`).first()).toBeHidden()
		expect(await runsOver(page)).toBe(false)
	})
})
