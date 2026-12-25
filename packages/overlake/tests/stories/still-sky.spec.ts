import type { Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STILL = `&globals=skyShows:still`
const story = (id: string, more = ``): string =>
	`/iframe.html?id=${id}&viewMode=story${more}`

/** What is in one of the story's skylights: a sum of its pixels. */
const picture = (page: Page, at = 0): Promise<number> =>
	page.evaluate((index) => {
		const canvas =
			document.querySelectorAll<HTMLCanvasElement>(`sky-window canvas`)[index]
		const context = canvas?.getContext(`2d`)
		if (!canvas || !context) return 0
		const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
		return data.reduce((sum, value, i) => (sum + value * (i + 1)) % 1e9, 0)
	}, at)

/** The color of the first skylight, as a whole. */
const color = (page: Page): Promise<number[]> =>
	page.evaluate(() => {
		const canvas =
			document.querySelector<HTMLCanvasElement>(`sky-window canvas`)
		const context = canvas?.getContext(`2d`)
		if (!canvas || !context) return []
		const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
		const sums = [0, 0, 0]
		for (const [i, value] of data.entries())
			if (i % 4 < 3) sums[i % 4] = (sums[i % 4] as number) + value
		return sums.map((sum) => Math.round((sum / data.length) * 4))
	})

/** Waits until a skylight shows a sky, and gives what it shows. */
async function shown(page: Page, at = 0): Promise<number> {
	await expect.poll(() => picture(page, at)).toBeGreaterThan(0)
	await page.waitForTimeout(600)
	return picture(page, at)
}

/** Counts the frames that a page asks for, and any renderer that it starts. */
const count = async (page: Page): Promise<void> => {
	await page.addInitScript(() => {
		const counts = { frames: 0, renderers: 0 }
		Object.assign(globalThis, { counts })
		const ask = requestAnimationFrame.bind(globalThis)
		globalThis.requestAnimationFrame = (step) =>
			ask((now) => {
				counts.frames++
				step(now)
			})
		const open = HTMLCanvasElement.prototype.getContext
		HTMLCanvasElement.prototype.getContext = function (
			this: HTMLCanvasElement,
			...rest: unknown[]
		) {
			if (String(rest[0]).startsWith(`webgl`)) counts.renderers++
			return Reflect.apply(open, this, rest) as null
		}
	})
}
const counts = (page: Page): Promise<{ frames: number; renderers: number }> =>
	page.evaluate(() => ({
		...(
			globalThis as unknown as Record<
				`counts`,
				{ frames: number; renderers: number }
			>
		).counts,
	}))

test(`a skylight that is held still is drawn once, and moves when let go`, async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: `no-preference` })
	await page.goto(story(`skylights--column-of-sky`, STILL))
	const held = await shown(page)
	await page.waitForTimeout(800)
	expect(await picture(page)).toBe(held)

	await page.evaluate(() => {
		document.documentElement.dataset[`skyWindows`] = ``
	})
	await page.waitForTimeout(1500)
	expect(await picture(page)).not.toBe(held)
})

test(`a still sky starts no renderer, and asks for no frames at rest`, async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: `no-preference` })
	await count(page)
	await page.goto(story(`skylights--panes`, `${STILL};weather:rain`))
	await shown(page)
	const second = async (): Promise<number> => {
		const { frames } = await counts(page)
		await page.waitForTimeout(1000)
		return (await counts(page)).frames - frames
	}
	// The page has settled once a whole second goes by without a frame.
	await expect.poll(second, { timeout: 10_000 }).toBe(0)
	expect(await second()).toBe(0)
	expect((await counts(page)).renderers).toBe(0)
})

test(`someone who asks for less motion has a still sky`, async ({ page }) => {
	await page.emulateMedia({ reducedMotion: `reduce` })
	await count(page)
	await page.goto(story(`skylights--column-of-sky`))
	await shown(page)
	expect((await counts(page)).renderers).toBe(0)
	await expect(page.locator(`[data-sky-source]`)).toHaveCount(0)
})

test(`a still sky is drawn again when the page moves it`, async ({ page }) => {
	await page.goto(
		story(`skylights--panes`, `${STILL};weather:partly-cloudy;daypart:day`),
	)
	const held = await shown(page)
	// No event tells of a row that is put in above.
	await page.evaluate(() => {
		const row = document.createElement(`div`)
		row.style.height = `140px`
		document.body.prepend(row)
	})
	await page.waitForTimeout(500)
	expect(await picture(page)).not.toBe(held)
})

test(`a new palette fades in, and ends as it would have begun`, async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: `no-preference` })
	await page.goto(
		story(`skylights--panes`, `${STILL};weather:snow;daypart:day`),
	)
	await shown(page)
	const day = await color(page)
	await page.evaluate(() => {
		document.documentElement.dataset[`palette`] = `snow-night`
	})
	await page.waitForTimeout(3200)
	const night = await color(page)
	expect(night).not.toEqual(day)
	await page.goto(
		story(`skylights--panes`, `${STILL};weather:snow;daypart:night`),
	)
	await shown(page)
	await expect.poll(() => color(page)).toEqual(night)
})

test(`a sky first shown while the page is fading is not held for the fade`, async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: `no-preference` })
	const at = (daypart: string, shows: string): string =>
		story(
			`skylights--panes`,
			`&globals=skyShows:${shows};weather:rain;daypart:${daypart}`,
		)
	await page.goto(at(`night`, `still`))
	await shown(page)
	await page.waitForTimeout(3000)
	const night = await color(page)
	for (const into of [500, 900, 1300]) {
		await page.goto(at(`day`, `off`))
		await page.waitForTimeout(1500)
		await page.evaluate(() => {
			document.documentElement.dataset[`palette`] = `rain-night`
		})
		await page.waitForTimeout(into)
		await page.evaluate(() => {
			document.documentElement.dataset[`skyWindows`] = `still`
		})
		// As light as at rest from the first, and not dark for the grey that
		// the ink is on its way through.
		let least = Number.POSITIVE_INFINITY
		for (let n = 0; n < 12; n++) {
			await page.waitForTimeout(100)
			const [red = 0] = await color(page)
			if (red) least = Math.min(least, red)
		}
		expect(least).toBeGreaterThan((night[0] ?? 0) * 0.8)
		await expect.poll(() => color(page)).toEqual(night)
	}
})

/**
 * The sky behind is soft, so what is fine is on the glass. Its fine detail
 * before a scroll of 100 pixels is laid over that after it, as it is and some
 * pixels up or down. How well they match is from -1 to 1.
 */
for (const mode of [`moving`, `still`]) {
	test(`frost goes with its surface and slides slowly on it, with the sky ${mode}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 900, height: 620 })
		await page.goto(
			story(
				`skylights--moving-and-still`,
				`&globals=weather:snow;daypart:day;grain:off`,
			),
		)
		await shown(page)
		// The palette it starts with has faded into the snow by then.
		await page.waitForTimeout(3500)
		const { slid, how } = await page.evaluate(async (still) => {
			const REACH = 5
			const canvas = document.querySelector<HTMLCanvasElement>(
				`[data-sky-windows="${still ? `still` : ``}"] sky-window canvas`,
			)
			const context = canvas?.getContext(`2d`)
			if (!canvas || !context) return { slid: 0, how: 0 }
			const { width, height } = canvas
			const fine = (): Float32Array => {
				const { data } = context.getImageData(0, 0, width, height)
				const red = (x: number, y: number): number =>
					data[(y * width + x) * 4] as number
				const detail = new Float32Array(width * height)
				for (let y = REACH; y < height - REACH; y++)
					for (let x = REACH; x < width - REACH; x++)
						detail[y * width + x] =
							4 * red(x, y) -
							red(x - REACH, y) -
							red(x + REACH, y) -
							red(x, y - REACH) -
							red(x, y + REACH)
				return detail
			}
			const before = fine()
			document.scrollingElement?.scrollBy(0, 100)
			await new Promise((done) => setTimeout(done, 900))
			const after = fine()
			const match = (by: number): number => {
				let [both, one, other] = [0, 0, 0]
				for (let y = Math.max(0, -by); y < height - Math.max(0, by); y++) {
					for (let x = 0; x < width; x++) {
						const was = before[y * width + x] as number
						const is = after[(y + by) * width + x] as number
						both += was * is
						one += was * was
						other += is * is
					}
				}
				return both / Math.sqrt(one * other || 1)
			}
			let best = { slid: 0, how: match(0) }
			for (const slid of [-100, -30, -8, 2, 4, 6, 8, 10, 12, 20, 40, 70, 100]) {
				const how = match(slid)
				if (how > best.how) best = { slid, how }
			}
			return best
		}, mode === `still`)
		// Stuck to its surface it would be at 0, and out in the sky at 100. Over a
		// moving sky, flakes have fallen across it in the meantime.
		expect(slid).toBeGreaterThanOrEqual(6)
		expect(slid).toBeLessThanOrEqual(10)
		if (mode === `still`) expect(how).toBeGreaterThan(0.8)
	})
}
