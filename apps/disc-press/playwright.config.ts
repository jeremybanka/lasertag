import { defineConfig, devices } from "@playwright/test"

const PORT = 4610
const CI = Boolean(process.env[`CI`])

/**
 * These drive the built page in a real browser, with the real server behind it
 * and programs that stand in for ffmpeg, dvdauthor and a drive.
 */
export default defineConfig({
	testDir: `tests/specs`,
	forbidOnly: CI,
	fullyParallel: true,
	reporter: CI ? [[`github`], [`list`]] : `list`,
	use: {
		...devices[`Desktop Chrome`],
		viewport: { width: 1440, height: 900 },
		baseURL: `http://localhost:${PORT}`,
		trace: `retain-on-failure`,
	},
	webServer: {
		command: `vp build && node tests/serve.ts ${PORT}`,
		url: `http://localhost:${PORT}/health`,
		reuseExistingServer: !CI,
		timeout: 120_000,
	},
})
