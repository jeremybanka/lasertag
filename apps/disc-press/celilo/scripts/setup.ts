import { defineHook, probeHttp, waitFor } from "@celilo/capabilities"

import type { DiscPressConfig } from "../types"

/** Give it its name on the network, and wait until it answers. */
export default defineHook<DiscPressConfig, ["private_web"], [], "on_install">({
	hook: "on_install",
	requires: ["private_web"],
	optional: [],
	handler: async ({ capabilities, config, logger, systems }) => {
		const [system] = systems
		if (!system?.ipv4_address)
			throw new Error("disc-press: no deployed system found")
		const { app_port: port, public_hostname: hostname } = config
		await capabilities.private_web.registerReverseProxy({
			hostname,
			path: "/",
			targetHost: system.ipv4_address,
			targetPort: port,
		})
		let last = ""
		const ready = await waitFor(
			async () => {
				const { detail, healthy } = await probeHttp(system, {
					port,
					path: "/health",
					expectStatus: 200,
				})
				last = detail
				return healthy
			},
			{ attempts: 20, intervalMs: 3000 },
		)
		if (!ready)
			throw new Error(
				`disc-press: it is not well (${last}). http://${system.ipv4_address}:${port}/health says what is missing: a program, or the burner at ${config.burner_url || "no address"}`,
			)
		logger.success(`the disc press is at https://${hostname}/`)
	},
})
