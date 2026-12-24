import { defineHook, execRunner, probe, probeHttp } from "@celilo/capabilities"

import type { DiscPressConfig } from "../types"

/** Whether it is running, has its programs, and can hear the burner. */
export default defineHook<DiscPressConfig, [], [], "health_check">({
	hook: "health_check",
	requires: [],
	optional: [],
	handler: async ({ config, systems }) => {
		const [system] = systems
		if (system === undefined)
			return {
				status: "unhealthy",
				checks: [
					{
						name: "system",
						status: "fail",
						message: "no deployed system found",
					},
				],
			}
		const service = probe(
			system,
			{ kind: "systemd", unit: "disc-press.service" },
			execRunner,
		)
		const health = await probeHttp(system, {
			port: config.app_port,
			path: "/health",
			expectStatus: 200,
			timeoutMs: 10_000,
		})
		return {
			status: service.healthy && health.healthy ? "healthy" : "unhealthy",
			checks: [
				{
					name: "service",
					status: service.healthy ? "pass" : "fail",
					message: service.detail,
				},
				{
					name: "programs_and_burner",
					status: health.healthy ? "pass" : "fail",
					message: health.detail,
				},
			],
		}
	},
})
