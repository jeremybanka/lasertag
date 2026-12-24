// The parts of README.mdx that come from the source, so they cannot go stale.
// galley.md runs these components each time it writes or checks the README.

import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

import type { Component } from "galley.md"
import { Markdown } from "galley.md"

/**
 * The README's table of components, by group. It must name every component
 * the package exports, once: writing or checking the README fails otherwise.
 */
const GROUPS: Readonly<Record<string, readonly string[]>> = {
	Type: [`TextBlock`, `PageHeader`, `MetroIcon`, `PixelIcon`],
	Tiles: [`StartTile`, `LiveTile`, `TileGrid`],
	Navigation: [
		`TurnstileView`,
		`FeatherGroup`,
		`PivotView`,
		`PanoramaView`,
		`PanoramaItem`,
		`AppBar`,
		`StatusBar`,
	],
	Controls: [
		`PushButton`,
		`IconButton`,
		`LinkButton`,
		`TextBox`,
		`AutoCompleteBox`,
		`CheckBox`,
		`RadioButton`,
		`ToggleSwitch`,
		`RangeSlider`,
		`StarRating`,
		`ListPicker`,
		`DatePicker`,
		`TimePicker`,
		`TimeSpanPicker`,
		`RecurringDaysPicker`,
		`LoopingSelector`,
		`AccentPicker`,
		`PickerField`,
		`PickerPage`,
	],
	Feedback: [
		`ProgressBar`,
		`LoadingBand`,
		`LoadingMark`,
		`ReconnectMark`,
		`LoadingText`,
		`MessageBox`,
		`ToastBanner`,
		`ContextMenu`,
	],
	Lists: [
		`ListRow`,
		`LongList`,
		`MultiselectList`,
		`GroupHeader`,
		`ExpanderView`,
		`CountBadge`,
		`ContactAvatar`,
	],
	Data: [`DataTable`, `DataChart`],
	"An application (`overlake/desk`)": [
		`DeskFrame`,
		`FrameColumn`,
		`LedgerTable`,
		`RecordSheet`,
		`FilterLine`,
		`SigilName`,
	],
	"Desk (`overlake/desk`)": [
		`DeskWorld`,
		`FormSheet`,
		`FormColumn`,
		`FormRow`,
		`FormPair`,
		`FormButton`,
		`FormCheck`,
		`FormChoice`,
		`FormDate`,
		`FormField`,
		`FormNumber`,
		`FormPicker`,
		`FormSlider`,
		`FormSwitch`,
		`DeskFold`,
		`DeskMessage`,
		`JumpList`,
		`HintPlate`,
		`KeyFan`,
	],
	Experimental: [
		`NoiseGrain`,
		`PageGround`,
		`SkyPicture`,
		`SkyWindow`,
		`SkyLight`,
		`ContourBackdrop`,
		`SigilMark`,
		`SigilAlias`,
		`CrossMarks`,
	],
}

const EXPORT_FROM = /export\s*\{([^}]*)\}\s*from\s*"([^"]+)"/g

/**
 * Every component the package exports, in the order its two
 * indexes, `src/index.ts` and `src/desk/index.ts`, export them: each capitalized value it takes from a `.tsx` module. Each one must
 * have its CSS Module beside it, as the README says.
 */
function exportedComponents(packageDirectory: string): string[] {
	return [`src`, `src/desk`].flatMap((directory) =>
		componentsOf(join(packageDirectory, directory)),
	)
}

function componentsOf(source: string): string[] {
	const index = readFileSync(join(source, `index.ts`), `utf8`)
	const components: string[] = []
	for (const [, names = ``, from = ``] of index.matchAll(EXPORT_FROM)) {
		if (!from.endsWith(`.tsx`)) continue
		for (const specifier of names.split(`,`)) {
			const words = specifier.trim().split(/\s+/)
			const name = words.at(-1) ?? ``
			if (words[0] === `type` || !/^[A-Z][a-z]/.test(name)) continue
			const stylesheet = join(source, from.replace(/\.tsx$/, `.module.css`))
			if (!existsSync(stylesheet)) {
				throw new Error(`${name} has no CSS Module at ${stylesheet}.`)
			}
			components.push(name)
		}
	}
	return components
}

/** How many components the package exports. */
export const ComponentCount: Component = (_props, { directory }) =>
	exportedComponents(directory).length

/** The table of every component the package exports, by group. */
export const ComponentTable: Component = (_props, { directory }) => {
	const exported = exportedComponents(directory)
	const listed = Object.values(GROUPS).flat()
	const problems = [
		...exported
			.filter((name) => !listed.includes(name))
			.map((name) => `${name} is exported but in no group.`),
		...listed
			.filter((name) => !exported.includes(name))
			.map((name) => `${name} is in a group but not exported.`),
		...listed
			.filter((name, at) => listed.indexOf(name) !== at)
			.map((name) => `${name} is in more than one group.`),
	]
	if (problems.length > 0) {
		throw new Error(
			[`Update GROUPS in scripts/readme.ts:`, ...problems].join(`\n- `),
		)
	}
	const rows = Object.entries(GROUPS).map(
		([group, names]) =>
			`| ${group} | ${names.map((name) => `\`${name}\``).join(`, `)} |`,
	)
	return Markdown({
		children: [`| Group | Components |`, `| --- | --- |`, ...rows].join(`\n`),
	})
}
