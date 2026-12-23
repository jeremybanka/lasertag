import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

/**
 * A picture is cast in the sky it is under, once it has loaded, and is not
 * seen before. One that cannot be read is shown as it was taken.
 */

test.use({ viewport: { width: 480, height: 900 } })

// What is drawn behind the page is off. Without a graphics card it takes most
// of the time these need.
async function open(page: Page, id: string): Promise<void> {
	await page.goto(
		`/iframe.html?id=${id}&viewMode=story&globals=weather:rain;daypart:day;skyShows:off;grain:off`,
	)
}

/** The picture is seen as it is in this sky: the color in its middle. */
async function isCast(image: Locator, sky: string): Promise<number[]> {
	await expect(image).toHaveAttribute(`data-cast`, sky)
	await expect(image).not.toHaveAttribute(`data-casting`)
	await expect(image).toHaveCSS(`opacity`, `0`)
	const canvas = image.locator(`xpath=following-sibling::canvas`)
	await expect(canvas).toBeVisible()
	return canvas.evaluate((element: HTMLCanvasElement) => {
		const { width, height } = element
		const context = element.getContext(`2d`) as CanvasRenderingContext2D
		const { data } = context.getImageData(width >> 1, height >> 1, 1, 1)
		return [...data.slice(0, 3)]
	})
}

/** The picture is seen as it was taken. */
async function isAsTaken(image: Locator): Promise<void> {
	await expect(image).not.toHaveAttribute(`data-casting`)
	await expect(image).not.toHaveAttribute(`data-cast`)
	await expect(image).toHaveCSS(`opacity`, `1`)
	await expect(image).toBeVisible()
	await expect(image.locator(`xpath=following-sibling::canvas`)).toBeHidden()
}

function under(page: Page, palette: string): Promise<void> {
	return page.evaluate((name) => {
		for (const scope of document.querySelectorAll<HTMLElement>(
			`[data-palette]:not(canvas)`,
		))
			scope.dataset[`palette`] = name
		document.documentElement.dataset[`palette`] = name
	}, palette)
}

/** A blue square, from anywhere. */
const BLUE = `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><rect width="90" height="90" fill="#1040ff"/></svg>`

for (const [what, story, picture] of [
	[`a face in a list`, `lists--marks`, `contact-avatar img`],
	[`the picture on a tile`, `tiles--sizes`, `start-tile img`],
	[`a picture on a live tile`, `tiles--sizes`, `live-tile img`],
] as const) {
	test(`${what} is cast, and again when the sky changes`, async ({ page }) => {
		await open(page, story)
		const image = page.locator(picture).first()
		const src = await image.getAttribute(`src`)
		const day = await isCast(image, `rain-day`)
		await under(page, `rain-night`)
		const night = await isCast(image, `rain-night`)
		expect(Math.max(...night)).toBeLessThan(Math.max(...day))
		await under(page, `rain-day`)
		expect(await isCast(image, `rain-day`)).toEqual(day)
		// The image itself is as the application gave it.
		expect(await image.getAttribute(`src`)).toBe(src)
	})
}

test(`a picture put in place of another is cast too, with no blue at night`, async ({
	page,
}) => {
	await open(page, `lists--marks`)
	const image = page.locator(`contact-avatar img`).first()
	await isCast(image, `rain-day`)
	await under(page, `clear-night`)
	const face = await isCast(image, `clear-night`)
	await image.evaluate((element: HTMLImageElement, svg) => {
		element.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
	}, BLUE)
	await expect.poll(() => isCast(image, `clear-night`)).not.toEqual(face)
	const [red = 0, , blue = 255] = await isCast(image, `clear-night`)
	expect(blue).toBeLessThanOrEqual(red + 3)
})

test(`a picture from elsewhere that is not shared is shown as it was taken`, async ({
	page,
}) => {
	const [closed, shared] = [
		`https://closed.test/a.svg`,
		`https://open.test/a.svg`,
	]
	const contentType = `image/svg+xml`
	// Asked for as shared, it is refused. Playwright would share it for us.
	await page.route(closed, (route) =>
		route.request().headers()[`origin`]
			? route.abort()
			: route.fulfill({ body: BLUE, contentType }),
	)
	await page.route(shared, (route) =>
		route.fulfill({
			body: BLUE,
			contentType,
			headers: { "access-control-allow-origin": `*` },
		}),
	)
	await open(page, `lists--marks`)
	const image = page.locator(`contact-avatar img`).first()
	await isCast(image, `rain-day`)
	const show = (src: string): Promise<void> =>
		image.evaluate((element: HTMLImageElement, next) => {
			element.src = next
		}, src)
	await show(closed)
	await isAsTaken(image)
	await show(shared)
	await isCast(image, `rain-day`)
})

test(`a picture that turns out to be from elsewhere does not spoil the rest`, async ({
	page,
}) => {
	const elsewhere = `https://closed.test/a.svg`
	await page.route(`**/moved.svg`, (route) =>
		route.fulfill({ status: 302, headers: { location: elsewhere } }),
	)
	await page.route(elsewhere, (route) =>
		route.fulfill({ body: BLUE, contentType: `image/svg+xml` }),
	)
	await open(page, `lists--marks`)
	const image = page.locator(`contact-avatar img`).first()
	const src = (await image.getAttribute(`src`)) as string
	const face = await isCast(image, `rain-day`)
	const show = (next: string): Promise<void> =>
		image.evaluate((element: HTMLImageElement, to) => {
			element.src = to
		}, next)
	await show(`/moved.svg`)
	await isAsTaken(image)
	await show(src)
	expect(await isCast(image, `rain-day`)).toEqual(face)
})

test(`a picture that is not there leaves its name in view`, async ({
	page,
}) => {
	await page.route(`**/ana*.webp`, (route) => route.abort())
	await open(page, `lists--marks`)
	await isAsTaken(
		page.locator(`contact-avatar img[alt="Ana Ferreira"]`).first(),
	)
})
