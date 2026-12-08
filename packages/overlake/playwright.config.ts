import { defineConfig, devices } from "@playwright/test"

const PORT = 6006
const CI = Boolean(process.env[`CI`])

/**
 * The story tests drive Storybook in a real browser with a real keyboard,
 * pointer and wheel. On CI they build Storybook and serve the build, so no
 * test waits on a dev server warming up. Anywhere else they use a Storybook
 * that is already running on the port, and start one the same way if not.
 */
export default defineConfig({
	testDir: `tests/stories`,
	forbidOnly: CI,
	fullyParallel: true,
	reporter: CI ? [[`github`], [`list`]] : `list`,
	use: {
		...devices[`Desktop Chrome`],
		baseURL: `http://localhost:${PORT}`,
		trace: `retain-on-failure`,
	},
	webServer: {
		command: `pnpm exec storybook build --quiet --output-dir storybook-static && python3 -m http.server ${PORT} --directory storybook-static`,
		url: `http://localhost:${PORT}/iframe.html`,
		reuseExistingServer: !CI,
		timeout: 180_000,
		env: { STORYBOOK_DISABLE_TELEMETRY: `1` },
	},
})
