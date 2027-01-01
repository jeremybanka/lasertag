/**
 * Every picture for low power, by name: each sky in three shapes, and what is
 * on the glass in rain and in snow. Each is fetched when it is first shown.
 *
 * `pnpm stills` renders the pictures.
 */
export const STILLS = {
	"clear-dawn-square": () => import("./stills/clear-dawn-square.webp"),
	"clear-dawn-tall": () => import("./stills/clear-dawn-tall.webp"),
	"clear-dawn-wide": () => import("./stills/clear-dawn-wide.webp"),
	"clear-day-square": () => import("./stills/clear-day-square.webp"),
	"clear-day-tall": () => import("./stills/clear-day-tall.webp"),
	"clear-day-wide": () => import("./stills/clear-day-wide.webp"),
	"clear-dusk-square": () => import("./stills/clear-dusk-square.webp"),
	"clear-dusk-tall": () => import("./stills/clear-dusk-tall.webp"),
	"clear-dusk-wide": () => import("./stills/clear-dusk-wide.webp"),
	"clear-night-square": () => import("./stills/clear-night-square.webp"),
	"clear-night-tall": () => import("./stills/clear-night-tall.webp"),
	"clear-night-wide": () => import("./stills/clear-night-wide.webp"),
	"cloudy-dawn-square": () => import("./stills/cloudy-dawn-square.webp"),
	"cloudy-dawn-tall": () => import("./stills/cloudy-dawn-tall.webp"),
	"cloudy-dawn-wide": () => import("./stills/cloudy-dawn-wide.webp"),
	"cloudy-day-square": () => import("./stills/cloudy-day-square.webp"),
	"cloudy-day-tall": () => import("./stills/cloudy-day-tall.webp"),
	"cloudy-day-wide": () => import("./stills/cloudy-day-wide.webp"),
	"cloudy-dusk-square": () => import("./stills/cloudy-dusk-square.webp"),
	"cloudy-dusk-tall": () => import("./stills/cloudy-dusk-tall.webp"),
	"cloudy-dusk-wide": () => import("./stills/cloudy-dusk-wide.webp"),
	"cloudy-night-square": () => import("./stills/cloudy-night-square.webp"),
	"cloudy-night-tall": () => import("./stills/cloudy-night-tall.webp"),
	"cloudy-night-wide": () => import("./stills/cloudy-night-wide.webp"),
	"partly-cloudy-dawn-square": () =>
		import("./stills/partly-cloudy-dawn-square.webp"),
	"partly-cloudy-dawn-tall": () =>
		import("./stills/partly-cloudy-dawn-tall.webp"),
	"partly-cloudy-dawn-wide": () =>
		import("./stills/partly-cloudy-dawn-wide.webp"),
	"partly-cloudy-day-square": () =>
		import("./stills/partly-cloudy-day-square.webp"),
	"partly-cloudy-day-tall": () =>
		import("./stills/partly-cloudy-day-tall.webp"),
	"partly-cloudy-day-wide": () =>
		import("./stills/partly-cloudy-day-wide.webp"),
	"partly-cloudy-dusk-square": () =>
		import("./stills/partly-cloudy-dusk-square.webp"),
	"partly-cloudy-dusk-tall": () =>
		import("./stills/partly-cloudy-dusk-tall.webp"),
	"partly-cloudy-dusk-wide": () =>
		import("./stills/partly-cloudy-dusk-wide.webp"),
	"partly-cloudy-night-square": () =>
		import("./stills/partly-cloudy-night-square.webp"),
	"partly-cloudy-night-tall": () =>
		import("./stills/partly-cloudy-night-tall.webp"),
	"partly-cloudy-night-wide": () =>
		import("./stills/partly-cloudy-night-wide.webp"),
	"rain-dawn-square": () => import("./stills/rain-dawn-square.webp"),
	"rain-dawn-tall": () => import("./stills/rain-dawn-tall.webp"),
	"rain-dawn-wide": () => import("./stills/rain-dawn-wide.webp"),
	"rain-day-square": () => import("./stills/rain-day-square.webp"),
	"rain-day-tall": () => import("./stills/rain-day-tall.webp"),
	"rain-day-wide": () => import("./stills/rain-day-wide.webp"),
	"rain-dusk-square": () => import("./stills/rain-dusk-square.webp"),
	"rain-dusk-tall": () => import("./stills/rain-dusk-tall.webp"),
	"rain-dusk-wide": () => import("./stills/rain-dusk-wide.webp"),
	"rain-glass": () => import("./stills/rain-glass.webp"),
	"rain-night-square": () => import("./stills/rain-night-square.webp"),
	"rain-night-tall": () => import("./stills/rain-night-tall.webp"),
	"rain-night-wide": () => import("./stills/rain-night-wide.webp"),
	"snow-dawn-square": () => import("./stills/snow-dawn-square.webp"),
	"snow-dawn-tall": () => import("./stills/snow-dawn-tall.webp"),
	"snow-dawn-wide": () => import("./stills/snow-dawn-wide.webp"),
	"snow-day-square": () => import("./stills/snow-day-square.webp"),
	"snow-day-tall": () => import("./stills/snow-day-tall.webp"),
	"snow-day-wide": () => import("./stills/snow-day-wide.webp"),
	"snow-dusk-square": () => import("./stills/snow-dusk-square.webp"),
	"snow-dusk-tall": () => import("./stills/snow-dusk-tall.webp"),
	"snow-dusk-wide": () => import("./stills/snow-dusk-wide.webp"),
	"snow-glass": () => import("./stills/snow-glass.webp"),
	"snow-night-square": () => import("./stills/snow-night-square.webp"),
	"snow-night-tall": () => import("./stills/snow-night-tall.webp"),
	"snow-night-wide": () => import("./stills/snow-night-wide.webp"),
} satisfies Record<string, () => Promise<{ default: string }>>
