// cspell:ignore spinbutton
import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=experiments-disc-workbench--workbench&viewMode=story&globals=skyShows:off;grain:off`

async function open(page: Page, width = 1312, height = 800): Promise<void> {
	await page.setViewportSize({ width, height })
	await page.goto(STORY)
	await page.locator(`disc-picture`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
}

const figure = (page: Page, name: string): Locator =>
	page.getByRole(`spinbutton`, { name, exact: true })
const layer = (page: Page, id: string): Locator =>
	page.locator(`disc-picture > [data-layer="${id}"]`)
const undo = (page: Page): Locator =>
	page.getByRole(`button`, { name: `Undo`, exact: true })

type Spot = { x: number; y: number }

async function middle(thing: Locator): Promise<Spot> {
	const box = await thing.boundingBox()
	if (box === null) throw new Error(`nothing to take hold of`)
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function pull(
	page: Page,
	from: Spot,
	dx: number,
	dy: number,
): Promise<void> {
	await page.mouse.move(from.x, from.y)
	await page.mouse.down()
	await page.mouse.move(from.x + dx / 2, from.y + dy / 2, { steps: 4 })
	await page.mouse.move(from.x + dx, from.y + dy, { steps: 4 })
	await page.mouse.up()
}

test(`one press and drag moves a layer, and one undo puts it back`, async ({
	page,
}) => {
	await open(page)
	// It was not in hand before: the same press takes it and moves it.
	await pull(page, await middle(layer(page, `selection`)), 90, -70)
	await expect(figure(page, `Across`)).not.toHaveValue(`54`)
	await expect(figure(page, `Down`)).not.toHaveValue(`346`)
	await undo(page).click()
	await expect(figure(page, `Across`)).toHaveValue(`54`)
	await expect(figure(page, `Down`)).toHaveValue(`346`)
	await expect(undo(page)).toBeDisabled()
})

test(`a corner sizes type with its box, and a side sizes the box alone`, async ({
	page,
}) => {
	await open(page)
	const hand = page.locator(`picture-hand`)
	await pull(page, await middle(hand.locator(`[data-edge="se"]`)), 60, 20)
	const size = Number(await figure(page, `Size of the type`).inputValue())
	expect(size).toBeGreaterThan(28)
	await expect(figure(page, `Across`)).toHaveValue(`54`)
	await undo(page).click()

	const side = await hand.locator(`[data-edge="e"]`).boundingBox()
	await pull(
		page,
		{ x: (side?.x ?? 0) + 8, y: (side?.y ?? 0) + (side?.height ?? 0) / 2 },
		30,
		0,
	)
	await expect(figure(page, `Size of the type`)).toHaveValue(`26`)
	expect(Number(await figure(page, `Width`).inputValue())).toBeGreaterThan(250)
})

test(`a second press on words writes them where they stand`, async ({
	page,
}) => {
	await open(page)
	await layer(page, `heading`).dblclick({ position: { x: 60, y: 20 } })
	const field = page.locator(`disc-picture > input`)
	await expect(field).toBeFocused()
	await page.keyboard.type(`night archive`)
	await page.keyboard.press(`Enter`)
	await expect(field).toHaveCount(0)
	await expect(layer(page, `heading`)).toHaveAccessibleName(`night archive`)
	// All that typing is one step.
	await undo(page).click()
	await expect(layer(page, `heading`)).toHaveAccessibleName(`signal archive`)
})

test(`a number is typed, reckoned, stepped and dragged`, async ({ page }) => {
	await open(page)
	const across = figure(page, `Across`)
	const box = page.locator(`form-number`, { has: across })
	await box.click()
	await expect(across).toBeFocused()
	await page.keyboard.type(`100+20`)
	await page.keyboard.press(`Enter`)
	await expect(across).toHaveValue(`120`)
	await page.keyboard.press(`Shift+ArrowUp`)
	await expect(across).toHaveValue(`130`)
	await page.keyboard.press(`Control+z`)
	await expect(across).toHaveValue(`120`)
	await page.keyboard.press(`Control+z`)
	await expect(across).toHaveValue(`54`)

	await page.keyboard.press(`Tab`)
	await pull(page, await middle(box), 40, 0)
	await expect(across).toHaveValue(`94`)
	await expect(across).not.toBeFocused()
})

test(`the timeline moves, trims and cuts, and the head goes along`, async ({
	page,
}) => {
	await open(page)
	const cue = page.locator(`[data-cue="c"]`)
	await pull(page, await middle(cue), -20, 0)
	await expect(cue).toHaveAttribute(`aria-pressed`, `true`)
	await expect(figure(page, `When it comes`)).not.toHaveValue(`6.7`)
	await undo(page).click()
	await expect(figure(page, `When it comes`)).toHaveValue(`6.7`)

	// Trimmed past the next one, it stops where that begins.
	await pull(page, await middle(cue.locator(`[data-end="to"]`)), 400, 0)
	await expect(figure(page, `When it goes`)).toHaveValue(`9.4`)
	await expect(figure(page, `When it comes`)).toHaveValue(`6.7`)

	const cut = page.locator(`[data-cut="1"]`)
	await pull(page, await middle(cut), -40, 0)
	await expect(cut).not.toHaveAccessibleName(`Start of afterglow, 0:06.0`)
})

test(`subtitles are placed on the picture`, async ({ page }) => {
	await open(page)
	await page.getByRole(`button`, { name: `subtitles` }).first().click()
	await page.getByRole(`button`, { name: `style` }).click()
	await expect(figure(page, `down`)).toHaveValue(`396`)
	await pull(page, await middle(page.locator(`cue-hand > button`)), -200, -200)
	expect(Number(await figure(page, `down`).inputValue())).toBeLessThan(260)
	await expect(page.getByRole(`radio`, { name: `left` })).toBeChecked()
})

for (const [width, height] of [
	[360, 740],
	[640, 600],
	[800, 390],
	[900, 1100],
	[1312, 800],
	[2000, 960],
] as const) {
	test(`nothing runs off the side at ${width} by ${height}`, async ({
		page,
	}) => {
		await open(page, width, height)
		for (const at of [`main`, `scenes`, `subtitles`]) {
			await page
				.locator(`disc-workbench header`)
				.getByRole(`button`, { name: at })
				.click()
			const wide = await page
				.locator(`words-part, disc-words, bench-words, disc-timeline`)
				.evaluateAll((parts) =>
					parts
						.filter((part) => part.scrollWidth > part.clientWidth + 1)
						.map((part) => part.localName),
				)
			expect(wide).toEqual([])
			const picture = await page.locator(`disc-picture`).boundingBox()
			expect(picture?.width).toBeGreaterThan(Math.min(250, width * 0.4))
		}
	})
}

test(`with little room the words are one pivot, and what is taken in hand comes to the front`, async ({
	page,
}) => {
	await open(page, 390, 800)
	const numbers = figure(page, `Across`)
	await expect(page.locator(`disc-list`)).toBeVisible()
	await expect(numbers).toBeHidden()
	await layer(page, `heading`).click({ position: { x: 20, y: 10 } })
	await expect(numbers).toBeVisible()
	await expect(page.locator(`disc-list`)).toBeHidden()
	// Wider, both are there, and still about the same layer.
	await page.setViewportSize({ width: 900, height: 1100 })
	await expect(numbers).toBeVisible()
	await expect(page.locator(`disc-list`)).toBeVisible()
	await expect(numbers).toHaveValue(`54`)
	await expect(figure(page, `Size of the type`)).toHaveValue(`52`)
})

test(`a playing disc takes the place of the work, unless both fit`, async ({
	page,
}) => {
	await open(page)
	const work = page.locator(`bench-stage disc-picture`)
	await page.getByRole(`button`, { name: `Play the disc` }).click()
	await expect(page.locator(`disc-live`)).toBeVisible()
	await expect(work).toBeHidden()
	await page.setViewportSize({ width: 2000, height: 960 })
	await expect(page.locator(`disc-live`)).toBeVisible()
	await expect(work).toBeVisible()
})

test(`the remote steers, skips and turns subtitles off`, async ({ page }) => {
	await open(page)
	await page.getByRole(`button`, { name: `Play the disc` }).click()
	const live = page.locator(`disc-live`)
	const press = (name: string): Promise<void> =>
		live.getByRole(`button`, { name, exact: true }).click()
	const place = live.locator(`live-said > span`)
	await expect(place).toHaveText(`main menu`)
	// A quarter is pressed out by its arrow: the middle of the wheel is ok.
	const down = live.getByRole(`button`, { name: `Down`, exact: true })
	const wheel = await down.boundingBox()
	await down.click({
		position: { x: (wheel?.width ?? 0) / 2, y: (wheel?.height ?? 0) * 0.88 },
	})
	await press(`ok`)
	await expect(place).toHaveText(`scenes menu`)
	await press(`Chapter after`)
	await expect(place).toContainText(`afterglow`)
	await press(`Chapter before`)
	await expect(place).toContainText(`low orbit`)
	await press(`Menu`)
	await expect(place).toHaveText(`main menu`)

	const subtitles = live.getByRole(`button`, { name: `Subtitles` })
	await expect(subtitles).toHaveAttribute(`aria-pressed`, `true`)
	await subtitles.click()
	await expect(subtitles).toHaveAttribute(`aria-pressed`, `false`)
})

test(`the part of the remote under the pointer opens onto the sky`, async ({
	page,
}) => {
	await open(page)
	await page.getByRole(`button`, { name: `Play the disc` }).click()
	const right = page.locator(`remote-wheel > button[data-way="right"]`)
	const sky = right.locator(`way-sky`)
	await expect(sky).toBeHidden()
	const wheel = await right.boundingBox()
	await right.hover({
		position: { x: (wheel?.width ?? 0) * 0.88, y: (wheel?.height ?? 0) / 2 },
	})
	await expect(sky).toBeVisible()
	await expect(page.locator(`wheel-hub hub-sky`)).toBeHidden()

	const menu = page.locator(`remote-key[data-at="menu"]`)
	await menu.hover()
	await expect(menu.locator(`key-sky`)).toBeVisible()
	await expect(sky).toBeHidden()
})

test(`each quarter of the wheel goes its own way, out to the rim`, async ({
	page,
}) => {
	await open(page)
	await page.getByRole(`button`, { name: `Play the disc` }).click()
	const ways = await page.locator(`remote-wheel`).evaluate((wheel) => {
		const { x, y, width } = wheel.getBoundingClientRect()
		const under = (dx: number, dy: number) => {
			const button = document
				.elementFromPoint(
					x + ((1 + dx) * width) / 2,
					y + ((1 + dy) * width) / 2,
				)
				?.closest(`button`)
			return button?.getAttribute(`aria-label`) ?? button?.textContent
		}
		return [
			under(0.3, -0.85),
			under(0.85, 0.3),
			under(-0.3, 0.85),
			under(-0.85, -0.3),
			under(0, 0),
		]
	})
	expect(ways).toEqual([`Up`, `Right`, `Down`, `Left`, `ok`])
})
