/**
 * What only a disc press has to do, drawn as overlake draws its icons: strokes
 * of one weight on a square of 26, with square ends. An icon that would be of
 * use to another application belongs in overlake.
 */
import { registerIcons } from "overlake"
import { flame, folderPlus } from "overlake/icons"

const icons = registerIcons({
	"add-folder": folderPlus,
	"add-image": `M13 22.5A9.5 9.5 0 1 1 22.5 13M13 13h.01M19.5 16v7M16 19.5h7`,
	backdrop: `M3 4.5h20v17H3zM4 14L12.5 5.5M7 20.5L22 5.5M16 20.5l6-6`,
	"begin-here": `M10 4.5h13v17H10zM4 4.5h.01M4 13h.01M4 21.5h.01`,
	"end-here": `M3 4.5h13v17H3zM22 4.5h.01M22 13h.01M22 21.5h.01`,
	flame,
	"import-subtitles": `M8 5H3v17h20V5h-5M13 2.5v9M9 8l4 4 4-4M8.5 17h9`,
	"join-chapters": `M3 13h6M6 9l4 4-4 4M23 13h-6M20 9l-4 4 4 4`,
	"new-menu": `M3 4.5h20v17H3zM13 9v8M9 13h8`,
	press: `M13 2.5v9M8.5 7.5L13 12l4.5-4.5M5.5 13.5C4 14.5 3 15.9 3 17.5 3 20.5 7.5 22.5 13 22.5S23 20.5 23 17.5c0-1.6-1-3-2.5-4`,
	"remove-footage": `M3 4.5h20v17H3zM9.5 9.5l7 7M16.5 9.5l-7 7`,
	"remove-menu": `M3 4.5h20v17H3zM9 13h8`,
	"throw-out": `M13 22.5A9.5 9.5 0 1 1 22.5 13M13 13h.01M17 17l5.5 5.5M22.5 17L17 22.5`,
})

declare module "overlake" {
	interface CustomIcons extends Record<keyof typeof icons, string> {}
}
