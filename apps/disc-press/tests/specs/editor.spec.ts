import type { Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

import { sampleDisc, sampleImage } from "../unit/sample.ts"

type Thing = {
	id: string
	kind: string
	name: string
	at?: number
	to?: number
	box?: { x: number; y: number; width: number; height: number }
	goal?: unknown
	items?: Thing[]
}
type Saved = {
	name: string
	menus: { id: string; name: string; items: Thing[] }[]
	tracks: { chapters: { name: string; at: number }[]; cues: unknown[] }[]
	look: { shadow: unknown }
}

/** Open the page at a disc of its own, so that no test sees another's. */
async function open(page: Page): Promise<string> {
	// By chance and not by the clock: two that begin at once are not to share one.
	const id = `spec${Math.random().toString(36).slice(2)}`
	await page.goto(`/health`)
	await page.evaluate(
		async ({ disc, id: own }) => {
			localStorage.clear()
			localStorage.setItem(`disc-press-open`, own)
			await fetch(`/api/discs/${own}`, {
				method: `PUT`,
				body: JSON.stringify({ disc: { ...disc, id: own }, edition: 0 }),
			})
		},
		{ disc: sampleDisc(), id },
	)
	await page.goto(`/`)
	// The sky is drawn by the processor here, and there is none to spare.
	await page.evaluate(() => {
		Object.assign(document.documentElement.dataset, {
			skyWindows: `off`,
			grain: `off`,
		})
	})
	await expect(page.locator(`menu-canvas [data-item=play]`)).toBeVisible()
	return id
}
/** The disc as the server has it. */
function saved(page: Page, id: string): Promise<Saved> {
	return page.evaluate(async (own) => {
		const answer = await fetch(`/api/discs/${own}`)
		return ((await answer.json()) as { disc: Saved }).disc
	}, id)
}
const thing = async (
	page: Page,
	id: string,
	name: string,
): Promise<Thing | undefined> => {
	const find = (items: Thing[]): Thing | undefined => {
		for (const item of items) {
			if (item.id === name) return item
			const inside = find(item.items ?? [])
			if (inside !== undefined) return inside
		}
		return undefined
	}
	return find((await saved(page, id)).menus.flatMap(({ items }) => items))
}
/** A point of the menu, in its own units, on the screen. */
async function on(page: Page, x: number, y: number): Promise<[number, number]> {
	const box = (await page.locator(`menu-canvas`).boundingBox())!
	return [box.x + (x / 1280) * box.width, box.y + (y / 720) * box.height]
}
async function drag(
	page: Page,
	from: [number, number],
	to: [number, number],
): Promise<void> {
	await page.mouse.move(...from)
	await page.mouse.down()
	await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2)
	await page.mouse.move(...to, { steps: 3 })
	await page.mouse.up()
}
const held = (page: Page) =>
	page.locator(`menu-canvas button[aria-pressed=true]`)

test(`a thing is dragged, and one press of z puts it back`, async ({
	page,
}) => {
	const id = await open(page)
	await drag(page, await on(page, 200, 330), await on(page, 400, 380))
	await expect
		.poll(async () => (await thing(page, id, `play`))?.box?.x)
		.toBeGreaterThan(290)
	await page.keyboard.press(`z`)
	await expect
		.poll(async () => (await thing(page, id, `play`))?.box)
		.toEqual({ x: 100, y: 300, width: 300, height: 60 })
})

test(`with the grid on, a drag and an arrow both land on it`, async ({
	page,
}) => {
	const id = await open(page)
	await page.keyboard.press(`n`)
	await expect(page.locator(`canvas-grid`)).toBeVisible()
	await drag(page, await on(page, 200, 330), await on(page, 307, 361))
	await expect
		.poll(async () => (await thing(page, id, `play`))?.box?.x)
		.toBe(200)
	expect((await thing(page, id, `play`))?.box?.y).toBe(340)
	await page.keyboard.press(`ArrowRight`)
	await expect
		.poll(async () => (await thing(page, id, `play`))?.box?.x)
		.toBe(220)
	await page.keyboard.press(`n`)
	await expect(page.locator(`canvas-grid`)).toBeHidden()
})

test(`things are grouped, gone into, stepped out of and ungrouped`, async ({
	page,
}) => {
	const id = await open(page)
	const names = async () =>
		(await saved(page, id)).menus[0]!.items.map(({ kind, name }) =>
			kind === `group` ? `group` : name,
		)
	await page.mouse.click(...(await on(page, 200, 330)))
	await page.keyboard.down(`Shift`)
	await page.mouse.click(...(await on(page, 200, 430)))
	await page.keyboard.up(`Shift`)
	await expect(held(page)).toHaveCount(2)
	await page.keyboard.press(`g`)
	await expect.poll(names).toEqual([`title`, `group`])
	await expect(held(page)).toHaveCount(1)
	await page.mouse.dblclick(...(await on(page, 200, 330)))
	await expect(held(page)).toHaveAttribute(`data-item`, `play`)
	await expect(page.locator(`canvas-scope`)).toBeVisible()
	await page.keyboard.press(`Escape`)
	await expect(held(page)).toHaveAttribute(`data-kind`, `group`)
	await page.keyboard.press(`Shift+G`)
	await expect.poll(names).toEqual([`title`, `play`, `more`])
})

test(`a frame from a track is dragged onto the menu, and then made a clip`, async ({
	page,
}) => {
	const id = await open(page)
	const strip = (await page.locator(`reel-strip`).boundingBox())!
	await page.mouse.click(strip.x + strip.width / 2, strip.y + 20)
	const picture = (await page.locator(`reel-picture`).boundingBox())!
	await drag(
		page,
		[picture.x + picture.width / 2, picture.y + picture.height / 2],
		await on(page, 900, 300),
	)
	const last = async () => (await saved(page, id)).menus[0]!.items.at(-1)
	await expect.poll(async () => (await last())?.kind).toBe(`footage`)
	const piece = (await last())!
	// Half way along the day, which is past noon: so it leads to noon.
	expect(piece.goal).toEqual({ track: `day`, chapter: 1 })
	expect(Math.abs(piece.at! - 25)).toBeLessThan(0.5)
	expect(Math.abs(piece.box!.x + piece.box!.width / 2 - 900)).toBeLessThan(3)
	await page.locator(`reel-form`).getByText(`clip`, { exact: true }).click()
	await expect
		.poll(async () => (await last())?.to ?? 0)
		.toBeGreaterThan(piece.at!)
})

test(`words are written where they stand, and Escape leaves them be`, async ({
	page,
}) => {
	const id = await open(page)
	await page.mouse.dblclick(...(await on(page, 200, 110)))
	const field = page.locator(`canvas-words textarea`)
	await expect(field).toBeFocused()
	await page.keyboard.type(`A new title`)
	await page.keyboard.press(`Enter`)
	await expect(field).toHaveCount(0)
	await expect
		.poll(async () => (await thing(page, id, `title`))?.name)
		.toBe(`A new title`)
	await page.keyboard.press(`Enter`)
	await expect(field).toBeFocused()
	await page.keyboard.type(`never mind`)
	await page.keyboard.press(`Escape`)
	await expect
		.poll(async () => (await thing(page, id, `title`))?.name)
		.toBe(`A new title`)
})

test(`a subtitle's shadow is set, and is on the screen`, async ({ page }) => {
	const id = await open(page)
	await page.keyboard.press(`e`)
	const field = (name: string) => page.getByRole(`spinbutton`, { name })
	await field(`How far right the shadow is`).fill(`6`)
	await field(`How soft the shadow is`).fill(`12`)
	await field(`How soft the shadow is`).press(`Enter`)
	await page
		.getByRole(`radiogroup`, { name: `The shadow's color` })
		.getByRole(`radio`, { name: `violet` })
		.click()
	await expect
		.poll(async () => (await saved(page, id)).look.shadow)
		.toEqual({ x: 6, y: 0, blur: 12, spread: 4, color: `#a78bfa`, cover: 100 })
	await page.getByRole(`radio`, { name: `plate` }).click()
	await expect(field(`How soft the shadow is`)).toHaveCount(0)
})

test(`a button goes on leading to its chapter when one is added`, async ({
	page,
}) => {
	const id = await open(page)
	await page.keyboard.press(`e`)
	await expect(page.locator(`track-screen`)).toBeVisible()
	await page.keyboard.press(`ArrowDown`)
	await page.keyboard.press(`m`)
	await expect
		.poll(async () => (await saved(page, id)).tracks[0]!.chapters.length)
		.toBe(3)
	expect((await thing(page, id, `noon`))?.goal).toEqual({
		track: `day`,
		chapter: 2,
	})
})

test(`the remote works the disc as a player would`, async ({ page }) => {
	await open(page)
	await page.keyboard.press(`e`)
	await page.keyboard.press(`e`)
	const said = page.locator(`screen-said span`)
	await expect(said).toContainText(`main menu`)
	const remote = page.getByRole(`group`, { name: `The remote` })
	// A quarter of a wheel: its middle is under the hub.
	const down = remote.getByRole(`button`, { name: `Down` })
	const { height, width } = (await down.boundingBox())!
	await down.click({ position: { x: width / 2, y: height - 12 } })
	await remote.getByRole(`button`, { name: `ok` }).click()
	await expect(said).toContainText(`scenes menu`)
	await page.keyboard.press(`Enter`)
	await expect(said).toContainText(`day, noon`)
	await page.keyboard.press(`,`)
	await expect(said).toContainText(`day, morning`)
	await remote.getByRole(`button`, { name: `Menu` }).click()
	await expect(said).toContainText(`menu`)
})

test(`a disc is pressed and burned from the page`, async ({ page }) => {
	const id = await open(page)
	await page.keyboard.press(`y`)
	const image = page.locator(`[aria-label=Images] [data-line]`).first()
	await expect(image).toContainText(`A Day & a <Night>`)
	await expect
		.poll(() =>
			page.evaluate(async (own) => {
				const { pressings } = (await (await fetch(`/api/state`)).json()) as {
					pressings: { disc: string; state: string }[]
				}
				return pressings.find(({ disc }) => disc === own)?.state
			}, id),
		)
		.toBe(`ready`)
	const drive = page.locator(`burn-drive`)
	await drive.getByRole(`button`, { name: `burn` }).click()
	await expect(page.getByRole(`group`, { name: `Burnt` })).toContainText(`done`)
})

test(`a fault is said, and a press goes to it`, async ({ page }) => {
	await open(page)
	await page.mouse.click(...(await on(page, 200, 430)))
	await page.mouse.click(...(await on(page, 200, 430)), { delay: 10 })
	await page.keyboard.press(`Escape`)
	await drag(page, await on(page, 200, 430), await on(page, 200, 350))
	const fault = page.locator(`fault-list [data-line]`).first()
	await expect(fault).toContainText(`play and more overlap`)
	await expect(fault).toHaveAttribute(`data-tone`, `danger`)
	await page.keyboard.press(`z`)
	await expect(page.locator(`fault-list [data-line]`)).toHaveCount(0)
})

test(`a disc that was changed somewhere else is not written over`, async ({
	page,
}) => {
	const id = await open(page)
	await page.evaluate(async (own) => {
		const { disc, edition } = (await (
			await fetch(`/api/discs/${own}`)
		).json()) as { disc: object; edition: number }
		await fetch(`/api/discs/${own}`, {
			method: `PUT`,
			body: JSON.stringify({ disc: { ...disc, name: `theirs` }, edition }),
		})
	}, id)
	await page.mouse.click(...(await on(page, 200, 330)))
	await page.keyboard.press(`ArrowRight`)
	const theirs = page.getByRole(`button`, { name: `take theirs` })
	await expect(theirs).toBeVisible()
	expect((await saved(page, id)).name).toBe(`theirs`)
	await theirs.click()
	await expect(page.locator(`disc-name`)).toContainText(`theirs`)
})

test(`a file that is dropped on the page is sent, and can be a track`, async ({
	page,
}) => {
	const id = await open(page)
	const name = `dropped ${id}.mp4`
	await page.evaluate((called) => {
		const data = new DataTransfer()
		data.items.add(new File([`video`], called, { type: `video/mp4` }))
		for (const type of [`dragenter`, `dragover`, `drop`])
			document.querySelector(`menu-canvas`)!.dispatchEvent(
				new DragEvent(type, {
					dataTransfer: data,
					bubbles: true,
					cancelable: true,
				}),
			)
	}, name)
	// It turns to the tracks by itself, which is where footage is.
	const line = page.locator(`footage-list [data-line]`, { hasText: name })
	await expect(line).toContainText(`press to add`)
	await line.click()
	await expect.poll(async () => (await saved(page, id)).tracks.length).toBe(3)
	await expect(line).toContainText(`on the disc`)
})

test(`an image that is dropped is there to burn, and so is a folder`, async ({
	page,
}) => {
	const id = await open(page)
	const [image, folder] = [`game ${id}`, `folder ${id}`]
	await page.evaluate(
		({ called, inside, whole }) => {
			const drop = (data: unknown): void => {
				const event = new DragEvent(`drop`, { bubbles: true, cancelable: true })
				Object.defineProperty(event, `dataTransfer`, { value: data })
				document.querySelector(`menu-canvas`)!.dispatchEvent(event)
			}
			const data = new DataTransfer()
			data.items.add(new File([new Uint8Array(whole)], `${called}.iso`))
			drop(data)
			// A page cannot make a folder to drop, so this is one in shape only.
			const file = (name: string) => ({
				name,
				isDirectory: false,
				file: (give: (file: File) => void) => {
					give(new File([name], name))
				},
			})
			const directory = (name: string, entries: unknown[]) => ({
				name,
				isDirectory: true,
				createReader: () => {
					const parts = [entries, []]
					return {
						readEntries: (give: (some: unknown[]) => void) => {
							give(parts.shift()!)
						},
					}
				},
			})
			const entry = directory(inside, [
				file(`Setup.exe`),
				directory(`Data`, [file(`readme.txt`)]),
			])
			drop({ files: [], items: [{ webkitGetAsEntry: () => entry }] })
		},
		{ called: image, inside: folder, whole: [...sampleImage()] },
	)
	const line = (name: string) =>
		page.locator(`burn-bench [data-line]`, { hasText: name })
	await expect(line(image)).toHaveCount(1)
	await expect(line(folder)).toHaveCount(1)
	await line(folder).click()
	await expect(line(folder)).toHaveAttribute(`aria-current`, `true`)
	const said = await page.evaluate(async (name) => {
		const { pressings } = (await (await fetch(`/api/state`)).json()) as {
			pressings: { id: string; name: string }[]
		}
		const { id: made } = pressings.find((each) => each.name === name)!
		return (await fetch(`/api/pressings/${made}/image`)).text()
	}, folder)
	expect(said).toContain(`Data/readme.txt: readme.txt\nSetup.exe: Setup.exe`)
})

test.describe(`on a phone`, () => {
	test.use({ viewport: { width: 390, height: 844 } })

	test(`nothing goes off the side, in any view`, async ({ page }) => {
		await open(page)
		for (const view of [`menus`, `tracks`, `player`, `burning`]) {
			await page.keyboard.press(view === `menus` ? `Escape` : `e`)
			await expect(
				page.locator(`desk-frame button[aria-current=true]`).first(),
			).toHaveText(view)
			await expect
				.poll(() => page.evaluate(() => document.documentElement.scrollWidth))
				.toBeLessThanOrEqual(390)
		}
	})
})
