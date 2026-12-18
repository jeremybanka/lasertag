import type { Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=navigation--panorama&viewMode=story&globals=skyShows:off;grain:off`

type Layers = {
	scroll: number
	window: number
	backdrop: [left: number, right: number]
	title: number
}

/** Where the panorama's layers are, from the window's left edge. */
function layers(page: Page): Promise<Layers> {
	return page.evaluate(() => {
		const view = document.querySelector(`panorama-view`)
		const backdrop = view?.querySelector(`panorama-backdrop`)
		const title = view?.querySelector(`h1`)
		const track = view?.querySelector(`panorama-track`)
		if (!view || !backdrop || !title || !track) {
			throw new Error(`no panorama`)
		}
		const edge = view.getBoundingClientRect()
		const far = backdrop.getBoundingClientRect()
		return {
			scroll: track.scrollLeft,
			window: edge.width,
			backdrop: [far.left - edge.left, far.right - edge.left] as [
				number,
				number,
			],
			title: title.getBoundingClientRect().left - edge.left,
		}
	})
}

test(`the backdrop pans the way the title does, slower, and is never cut off`, async ({
	page,
}) => {
	await page.goto(STORY)
	const track = page.locator(`panorama-track`)
	await track.waitFor()
	// The layers arrive from the right before they rest.
	await expect.poll(async () => (await layers(page)).backdrop[0]).toBe(0)
	const seen = [await layers(page)]
	await track.focus()
	for (let section = 1; section < 3; section++) {
		const before = seen.at(-1)?.scroll ?? 0
		await page.keyboard.press(`ArrowRight`)
		await expect
			.poll(async () => (await layers(page)).scroll)
			.toBeGreaterThan(before + 100)
		await page.waitForTimeout(900)
		seen.push(await layers(page))
	}
	for (const [at, now] of seen.entries()) {
		// It covers the window wherever the panorama stands.
		expect(now.backdrop[0]).toBeLessThanOrEqual(0.5)
		expect(now.backdrop[1]).toBeGreaterThanOrEqual(now.window - 0.5)
		const last = seen[at - 1]
		if (last === undefined) continue
		const sections = now.scroll - last.scroll
		const title = last.title - now.title
		const backdrop = last.backdrop[0] - now.backdrop[0]
		// All three go left, each slower than the one in front of it.
		expect(backdrop).toBeGreaterThan(0)
		expect(backdrop).toBeLessThan(title)
		expect(title).toBeLessThan(sections)
	}
})
