import type { CustomIcons } from "./custom-icons.ts"

/**
 * Application bar glyphs, drawn as strokes on the 26-pixel square that sits
 * inside a 48-pixel icon button.
 *
 * Strokes end square, so one that runs into another stops short of its middle:
 * its end is then inside the other, and no corner hangs out past the joint.
 *
 * Two strokes that do not touch stand about 1.8 units apart, a pixel and a
 * half at bar size, and no counter is narrower: anything closer fills in.
 */
export const ICON_PATHS = {
	add: `M13 4v18M4 13h18`,
	back: `M22 13H5M12 5l-8 8 8 8`,
	camera: `M3 8h5l2-3h6l2 3h5v13H3zM17 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0z`,
	check: `M4 14l6 6L22 7`,
	clock: `M23 13a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM13 7v6l4 3`,
	close: `M5 5l16 16M21 5L5 21`,
	command: `M4 6l7 7-7 7M13 21h9`,
	delete: `M5 7h16M10 7V3h6v4M7.08 8.2L8 22h10l.92-13.8`,
	download: `M13 3v14M6 11l7 7 7-7M4 23h18`,
	edit: `M4 22l1-5L18 4l4 4L9 21zM15 7l4 4`,
	favorite: `M13 3l3.1 6.6 7 .9-5.1 4.9 1.3 7.1L13 19l-6.3 3.5L8 15.4 2.9 10.5l7-.9z`,
	list: `M4 7h18M4 13h18M4 19h18`,
	mail: `M3 6h20v14H3zM3.95 6.76L13 14l9.05-7.24`,
	more: `M5 13h.01M13 13h.01M21 13h.01`,
	next: `M4 13h17M14 5l8 8-8 8`,
	overview: `M4 4h7v7H4zM15 4h7v7h-7zM4 15h7v7H4zM15 15h7v7h-7z`,
	pause: `M9 5v16M17 5v16`,
	people: `M17 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM5 22c0-4.4 3.6-7 8-7s8 2.6 8 7`,
	play: `M8 5l13 8-13 8z`,
	redo: `M20.8 10H10a6 6 0 0 0 0 12h7M16 4.5l5.5 5.5-5.5 5.5`,
	search: `M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM16 16l6.5 6.5`,
	"skip-back": `M21 5L9 13l12 8zM4 6v14`,
	"skip-forward": `M5 5l12 8-12 8zM22 6v14`,
	subtitles: `M3 4.5h20v17H3zM8 11.5h2.5M15 11.5h3M8 16.5h5.5M18 16.5h.01`,
	train: `M6 3h14v15H6zM6.2 9.5h13.6M10 13.7h.01M16 13.7h.01M8.8 18.2L6 23M17.2 18.2L20 23`,
	undo: `M5.2 10H16a6 6 0 0 1 0 12H9M10 4.5L4.5 10l5.5 5.5`,
} as const

/** One of ours, or one that the application has registered. */
export type IconName =
	| Extract<keyof CustomIcons, string>
	| keyof typeof ICON_PATHS

const registered = new Map<string, string>()

/**
 * Give icons of your own names, which then go wherever a name of ours does: a
 * button, a command, a toast. Each is a path of strokes, drawn by the rules
 * above. Do it once, before the first of them is drawn, and tell TypeScript:
 *
 * ```ts
 * import { registerIcons } from "overlake"
 *
 * const icons = registerIcons({ kite: `M13 3l8 8-8 12-8-12z` })
 *
 * declare module "overlake" {
 * 	interface CustomIcons extends Record<keyof typeof icons, string> {}
 * }
 * ```
 *
 * A name that is ours too is yours from then on, so that an icon we add later
 * never takes the place of one you have.
 */
export function registerIcons<
	const Icons extends Readonly<Record<string, string>>,
>(icons: Icons): Icons {
	for (const [name, path] of Object.entries(icons)) registered.set(name, path)
	return icons
}

/** The path of an icon, whoever drew it. */
export function iconPath(name: IconName): string {
	const path =
		registered.get(name) ?? (ICON_PATHS as Record<string, string>)[name]
	if (path === undefined)
		throw new Error(
			`overlake: there is no icon named "${name}". Register it with registerIcons before it is drawn.`,
		)
	return path
}
