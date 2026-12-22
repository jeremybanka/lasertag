import { expect, test } from "@playwright/test"

/**
 * A press on content opens or picks what it shows, and its words are that
 * thing's. A press on a command does what it says, in two words at most. The
 * style guide tells them apart; a button that is content has this.
 */
const CONTENT = `[data-content]`

/** What is only ever a command, whatever it is given to hold. */
const COMMANDS = `push-button, link-button, icon-button, form-button, app-bar`

/** The stories are looked over in shares, so no test has too many. */
const SHARES = [0, 1, 2, 3, 4, 5]

for (const share of SHARES) {
	test(`no command has more than two words (${share + 1} of ${SHARES.length})`, async ({
		page,
	}) => {
		test.slow()
		await page.goto(`/index.json`)
		const index = JSON.parse(
			(await page.locator(`body`).textContent()) ?? ``,
		) as { entries: Record<string, { type: string }> }
		const stories = Object.entries(index.entries)
			.filter(([, { type }]) => type === `story`)
			.map(([id]) => id)
			.filter((_, at) => at % SHARES.length === share)
		expect(stories.length).toBeGreaterThan(0)
		const wordy: string[] = []
		for (const id of stories) {
			await page.goto(
				`/iframe.html?id=${id}&viewMode=story&globals=skyShows:off;grain:off`,
			)
			await page.locator(`#storybook-root > *`).first().waitFor()
			const found = await page.evaluate(
				(content) =>
					[...document.querySelectorAll(`button, link-button a`)]
						.filter((each) => !each.matches(content))
						.map((each) => {
							const copy = each.cloneNode(true) as Element
							for (const key of copy.querySelectorAll(`kbd, svg`)) key.remove()
							// Parts laid side by side are words apart.
							return [...copy.childNodes]
								.filter((part) => part.nodeType !== Node.COMMENT_NODE)
								.map((part) => part.textContent ?? ``)
								.join(` `)
								.trim()
						})
						.filter((words) => words.split(/\s+/).length > 2),
				CONTENT,
			)
			wordy.push(...found.map((words) => `${id}: ${words}`))
			// Nor is a command let off by being called content.
			await expect(page.locator(`:is(${COMMANDS}) ${CONTENT}`), id).toHaveCount(
				0,
			)
		}
		expect(wordy).toEqual([])
	})
}
