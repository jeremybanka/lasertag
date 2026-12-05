import type { Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

test.use({ viewport: { width: 480, height: 900 } })

/** The animations running on the pages that are moving, as `page=state:names`. */
async function moving(page: Page): Promise<string[]> {
	return page.evaluate(() =>
		[...document.querySelectorAll<HTMLElement>(`turnstile-view > section`)]
			.filter((section) => section.dataset[`state`] !== `idle`)
			.map((section) => {
				// CSS modules suffix each keyframes name; keep the name itself.
				const names = getComputedStyle(section)
					.animationName.split(`, `)
					.map((name) => name.replace(/^_/, ``).replace(/_\w+_\d+$/, ``))
				return `${section.dataset[`page`]}=${section.dataset[`state`]}:${names.join(`+`)}`
			}),
	)
}

const EXPECTED = {
	turnstile: [`forward`, `backward`],
	"slide-up": [`slide-up`, `slide-down`],
	"slide-left": [`slide-left`, `slide-right`],
	swivel: [`swivel-forward`, `swivel-backward`],
	"swivel-full-screen": [`swivel-full-screen`, `swivel-full-screen`],
	rotate: [`rotate-clockwise`, `rotate-counterclockwise`],
} as const

test(`each transition leaves and arrives on the toolkit's storyboards`, async ({
	page,
}) => {
	await page.goto(`/iframe.html?id=navigation--page-transitions&viewMode=story`)
	await page.locator(`turnstile-view`).waitFor()
	for (const [kind, [ahead, behind]] of Object.entries(EXPECTED)) {
		await page.getByRole(`radio`, { name: kind, exact: true }).check()
		await page.getByRole(`button`, { name: `go forward` }).click()
		const fade = kind === `rotate`
		await expect
			.poll(() => moving(page))
			.toEqual([
				`home=out:${ahead}-out${fade ? `+fade-out` : ``}`,
				`detail=in:${ahead}-in${fade ? `+fade-in` : ``}`,
			])
		await page.getByRole(`button`, { name: `go back` }).click()
		await expect
			.poll(() => moving(page))
			.toEqual([
				`home=in:${behind}-in${fade ? `+fade-in` : ``}`,
				`detail=out:${behind}-out${fade ? `+fade-out` : ``}`,
			])
		await expect(page.getByRole(`button`, { name: `go forward` })).toBeVisible()
	}
})

test(`the sideways slides are slower`, async ({ page }) => {
	await page.goto(`/iframe.html?id=navigation--page-transitions&viewMode=story`)
	await page.locator(`turnstile-view`).waitFor()
	await page.getByRole(`radio`, { name: `slide-left`, exact: true }).check()
	await page.getByRole(`button`, { name: `go forward` }).click()
	const arriving = page.locator(`turnstile-view > section[data-state="in"]`)
	await expect
		.poll(() =>
			arriving.evaluate((section) => {
				const style = getComputedStyle(section)
				return `${style.animationDuration} after ${style.animationDelay}`
			}),
		)
		.toBe(`0.5s after 0.3s`)
})

test(`a pivot item's lines come in on a slant and settle`, async ({ page }) => {
	await page.goto(`/iframe.html?id=navigation--pivot&viewMode=story`)
	await page.locator(`pivot-view`).waitFor()
	await page.getByRole(`tab`, { name: `unread` }).click()
	// Each line's offset 100ms in, while every line still holds where it
	// started, or `still` once it has settled. The animation is paused to
	// read it and then let go on.
	const lines = (): Promise<(number | `still`)[]> =>
		page.evaluate(() =>
			[
				...document.querySelectorAll<HTMLElement>(
					`pivot-view section[data-state="in"] [data-slide-in]`,
				),
			].map((element) => {
				const [animation] = element.getAnimations()
				if (animation === undefined) return `still`
				const at = animation.currentTime
				animation.pause()
				animation.currentTime = 100
				const offset = Number.parseFloat(getComputedStyle(element).translate)
				animation.currentTime = at
				animation.play()
				return Math.round(offset)
			}),
		)
	// Two rows of two lines; the second line of each starts twice as far out.
	await expect.poll(lines).toEqual([40, 80, 40, 80])
	await expect.poll(lines).toEqual([`still`, `still`, `still`, `still`])
})
