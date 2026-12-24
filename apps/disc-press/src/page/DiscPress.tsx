import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount, useGetter, useSetter } from "@atom.io/spa"
import type { BarAsk, BarChoice, BarCommand } from "overlake/desk"
import { DeskFrame, turning } from "overlake/desk"

import type { Alignment } from "../model/boxes.ts"
import { ALIGNMENTS } from "../model/boxes.ts"
import type { Way } from "../model/buttons.ts"
import type { Fault } from "../model/checks.ts"
import { chapterAt } from "../model/disc.ts"
import type { Disc, Item, Menu, Track } from "../model/disc.ts"
import type { Drive, Footage, Pressing, PressState } from "../model/protocol.ts"
import { canGroup } from "../model/tree.ts"
import type { Naming } from "./ask-state.ts"
import { choose, choosingAtom, name, namingAtom } from "./ask-state.ts"
import { bringPart } from "./bench-state.ts"
import {
	burnIn,
	openDrives,
	pressingSelector,
	whyNotHere,
} from "./burn-state.ts"
import { BurnBench } from "./BurnBench.tsx"
import {
	align,
	back,
	nudge,
	pickAll,
	toggleGrid,
	turnTo,
} from "./canvas-deeds.ts"
import {
	addBlock,
	addMenu,
	addWords,
	copyHeld,
	cueAtom,
	discSelector,
	edit,
	editItem,
	enterHeld,
	faultsSelector,
	gridAtom,
	groupHeld,
	heldItemsSelector,
	historyAtom,
	keepingAtom,
	letGo,
	menuInHandSelector,
	momentAtom,
	newDisc,
	openAt,
	openDisc,
	openLast,
	placeBackdrop,
	placePiece,
	redo,
	removeHeld,
	removeMenu,
	removeTrack,
	reshape,
	rollingAtom,
	scopeAtom,
	settle,
	stackHeld,
	trackInHandSelector,
	undo,
	ungroupHeld,
} from "./disc-state.ts"
import { DiscName } from "./DiscName.tsx"
import { DiscPlayer } from "./DiscPlayer.tsx"
import css from "./DiscPress.module.css"
import { pickFolder, pickImages, takeDrop } from "./image-deeds.ts"
import { ask, attempt, listen, pickFootage, pressAtom } from "./link.ts"
import { MenuBench } from "./MenuBench.tsx"
import {
	enter,
	playerAtom,
	skip,
	steer,
	toggleSubtitles,
	toMenu,
} from "./player-state.ts"
import { drawingAtom, pressDisc } from "./press-disc.ts"
import { pieceSelector } from "./reel-state.ts"
import {
	addChapter,
	addCue,
	goTo,
	importCues,
	removeChapter,
	removeCue,
	roll,
	step,
	trim,
} from "./track-deeds.ts"
import { TrackBench } from "./TrackBench.tsx"
import { deskViews } from "./views.ts"

const WAYS: readonly Way[] = [`up`, `left`, `down`, `right`]
const NEW = `new disc`

/**
 * An editor for DVDs, and the press that makes them: menus, tracks, a player
 * to try the disc in, and the drives.
 */
export function DiscPress(): SpaElement {
	const getView = useGetter(deskViews.view)
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getMenu = useGetter(menuInHandSelector) as () => Menu | undefined
	const getTrack = useGetter(trackInHandSelector) as () => Track | undefined
	const getHeld = useGetter(heldItemsSelector) as () => Item[]
	const getScope = useGetter(scopeAtom)
	const getGrid = useGetter(gridAtom)
	const getHistory = useGetter(historyAtom)
	const getKeeping = useGetter(keepingAtom)
	const getPiece = useGetter(pieceSelector)
	const getMoment = useGetter(momentAtom)
	const getRolling = useGetter(rollingAtom)
	const getCue = useGetter(cueAtom)
	const getPlayer = useGetter(playerAtom)
	const getPress = useGetter(pressAtom) as () => PressState | undefined
	const getPressing = useGetter(pressingSelector) as () => Pressing | undefined
	const getFaults = useGetter(faultsSelector) as () => Fault[]
	const getDrawing = useGetter(drawingAtom)
	const getNaming = useGetter(namingAtom)
	const setNaming = useSetter(namingAtom)
	const getChoosing = useGetter(choosingAtom)

	let stop: (() => void) | undefined
	onMount(() => {
		stop = listen()
		attempt(openLast())
	})
	onCleanup(() => stop?.())

	/** Something that can only be done with something in hand. */
	const none = (): string | false =>
		getHeld().length === 0 && `take hold of something first`
	const groups = (): boolean => getHeld().some(({ kind }) => kind === `group`)
	const chapter = (): number =>
		getTrack() === undefined ? 0 : chapterAt(getTrack()!, getMoment())

	const menuCommands = (): BarCommand[] => [
		...WAYS.map((way) => ({
			id: `nudge-${way}`,
			label: way,
			title: `move what is in hand ${way}`,
			group: `canvas`,
			role: way,
			run: () => nudge(way),
		})),
		{
			id: `next-thing`,
			label: `next thing`,
			title: `take hold of the next thing`,
			group: `canvas`,
			keys: [`.`],
			run: () => turnTo(1),
		},
		{
			id: `thing-before`,
			label: `thing before`,
			title: `take hold of the thing before`,
			group: `canvas`,
			keys: [`,`],
			run: () => turnTo(-1),
		},
		{
			id: `enter`,
			label: `go in`,
			title: `go into the group, or write the words`,
			icon: getHeld()[0]?.kind === `group` ? `enter` : `edit`,
			group: `canvas`,
			keys: [`Enter`],
			off:
				none() ||
				(getHeld()[0]?.kind !== `group` &&
					getHeld()[0]?.kind !== `words` &&
					`only a group or words can be gone into`),
			run: enterHeld,
		},
		{
			id: `out`,
			label: `step out`,
			title: `let go, or leave the group`,
			icon: `exit`,
			group: `canvas`,
			role: `back`,
			off:
				getHeld().length === 0 &&
				getScope() === undefined &&
				`nothing is in hand`,
			run: back,
		},
		{
			id: `words`,
			label: `add words`,
			icon: `text`,
			group: `add`,
			keys: [`t`],
			words: [`text`, `type`, `title`],
			run: addWords,
		},
		{
			id: `block`,
			label: `add block`,
			icon: `square`,
			group: `add`,
			keys: [`b`],
			words: [`rectangle`, `box`, `shape`],
			run: addBlock,
		},
		{
			id: `footage`,
			label: `place footage`,
			title: `place the frame or clip from the reel`,
			icon: `film`,
			group: `add`,
			keys: [`f`],
			words: [`video`, `still`, `thumbnail`, `track`],
			off: getPiece() === undefined && `the disc has no track yet`,
			run: () => {
				bringPart(`menus`, `footage`)
				placePiece(getPiece()!)
			},
		},
		{
			id: `backdrop`,
			label: `place backdrop`,
			title: `put the frame or clip behind the whole menu`,
			icon: `backdrop`,
			group: `add`,
			keys: [`shift f`],
			off: getPiece() === undefined && `the disc has no track yet`,
			run: () => placeBackdrop(getPiece()!),
		},
		{
			id: `group`,
			label: `group`,
			title: `make one thing of what is in hand`,
			icon: `group`,
			group: `arrange`,
			keys: [`g`],
			off:
				!canGroup(
					getMenu()?.items ?? [],
					getHeld().map(({ id }) => id),
				) && `take hold of two things or more`,
			run: groupHeld,
		},
		{
			id: `ungroup`,
			label: `ungroup`,
			icon: `ungroup`,
			group: `arrange`,
			keys: [`shift g`],
			off: !groups() && `no group is in hand`,
			run: ungroupHeld,
		},
		{
			id: `raise`,
			label: `bring forward`,
			icon: `bring-forward`,
			group: `arrange`,
			keys: [`r`],
			off: none(),
			run: () => stackHeld(1),
		},
		{
			id: `lower`,
			label: `send back`,
			icon: `send-back`,
			group: `arrange`,
			keys: [`shift r`],
			off: none(),
			run: () => stackHeld(-1),
		},
		{
			id: `align`,
			label: `align`,
			icon: `align-left`,
			group: `arrange`,
			keys: [`i`],
			off: none(),
			run: () => choose(`align`),
		},
		{
			id: `grid`,
			label: `grid`,
			title: `snap to the grid`,
			icon: `grid`,
			group: `canvas`,
			keys: [`n`],
			words: [`snap`],
			on: getGrid().on,
			run: toggleGrid,
		},
		{
			id: `remove`,
			label: `remove`,
			group: `canvas`,
			role: `remove`,
			icon: `delete`,
			off: none(),
			run: removeHeld,
		},
		{
			id: `copy`,
			label: `copy`,
			icon: `copy`,
			group: `canvas`,
			role: `copy`,
			off: none(),
			run: copyHeld,
		},
		{
			id: `pick`,
			label: `pick all`,
			title: `take hold of everything in reach`,
			icon: `select`,
			group: `canvas`,
			role: `pick`,
			run: pickAll,
		},
		{
			id: `new-menu`,
			label: `new menu`,
			icon: `new-menu`,
			group: `menu`,
			keys: [`m`],
			run: addMenu,
		},
		{
			id: `open-at`,
			label: `open here`,
			title: `have players open at this menu`,
			icon: `home`,
			group: `menu`,
			off:
				getDisc()?.menus[0]?.id === getMenu()?.id && `it is the first already`,
			run: () => openAt(getMenu()!),
		},
		{
			id: `remove-menu`,
			label: `remove menu`,
			icon: `remove-menu`,
			group: `menu`,
			off: (getDisc()?.menus.length ?? 0) < 2 && `a disc needs a menu`,
			run: () => removeMenu(getMenu()!),
		},
	]

	const trackCommands = (): BarCommand[] => {
		const off = getTrack() === undefined && `the disc has no track yet`
		const by = (seconds: number) => () => step(seconds)
		return [
			{
				id: `sooner`,
				label: `sooner`,
				title: `back a second`,
				group: `track`,
				role: `left`,
				off,
				run: by(-1),
			},
			{
				id: `later`,
				label: `later`,
				title: `on a second`,
				group: `track`,
				role: `right`,
				off,
				run: by(1),
			},
			{
				id: `much-sooner`,
				label: `much sooner`,
				title: `back ten seconds`,
				group: `track`,
				role: `up`,
				off,
				run: by(-10),
			},
			{
				id: `much-later`,
				label: `much later`,
				title: `on ten seconds`,
				group: `track`,
				role: `down`,
				off,
				run: by(10),
			},
			{
				id: `play`,
				label: getRolling() ? `pause` : `play`,
				group: `track`,
				keys: [`Enter`, ` `],
				icon: getRolling() ? `pause` : `play`,
				off,
				run: roll,
			},
			{
				id: `chapter-before`,
				label: `chapter before`,
				group: `track`,
				keys: [`,`],
				icon: `skip-back`,
				off,
				run: () => {
					const { at } = getTrack()!.chapters[chapter()]!
					// From well into a chapter it goes back to where that began.
					const early = getMoment() - at < 1
					goTo(
						getTrack()!.chapters[Math.max(0, chapter() - (early ? 1 : 0))]!.at,
					)
				},
			},
			{
				id: `next-chapter`,
				label: `next chapter`,
				group: `track`,
				keys: [`.`],
				icon: `skip-forward`,
				off:
					off ||
					(getTrack()!.chapters[chapter() + 1] === undefined &&
						`it is the last one`),
				run: () => goTo(getTrack()!.chapters[chapter() + 1]!.at),
			},
			{
				id: `mark`,
				label: `mark chapter`,
				title: `begin a chapter here`,
				icon: `bookmark`,
				group: `track`,
				keys: [`m`],
				off,
				run: addChapter,
			},
			{
				id: `unmark`,
				label: `join chapter`,
				title: `join this chapter to the one before`,
				icon: `join-chapters`,
				group: `track`,
				keys: [`shift m`],
				off: off || (chapter() === 0 && `it is the first one`),
				run: () => removeChapter(getTrack()!.chapters[chapter()]!.id),
			},
			{
				id: `begin`,
				label: `begin here`,
				title: `have the track begin here`,
				icon: `begin-here`,
				group: `track`,
				keys: [`i`],
				off,
				run: () => trim(`from`),
			},
			{
				id: `end`,
				label: `end here`,
				title: `have the track end here`,
				icon: `end-here`,
				group: `track`,
				keys: [`o`],
				off,
				run: () => trim(`to`),
			},
			{
				id: `subtitle`,
				label: `add subtitle`,
				group: `subtitles`,
				keys: [`t`],
				icon: `subtitles`,
				off,
				run: () => {
					addCue()
					bringPart(`tracks`, `cues`)
				},
			},
			{
				id: `import`,
				label: `import subtitles`,
				title: `take subtitles from an srt file`,
				icon: `import-subtitles`,
				group: `subtitles`,
				off,
				run: importCues,
			},
			{
				id: `remove`,
				label: `remove`,
				title: `remove the subtitle in hand, or else the track`,
				icon: `delete`,
				group: `track`,
				role: `remove`,
				off,
				run: () => {
					if (getCue() === undefined) removeTrack(getTrack()!)
					else removeCue(getCue()!)
				},
			},
			{
				id: `add-footage`,
				label: `add footage`,
				icon: `upload`,
				group: `track`,
				keys: [`f`],
				words: [`video`, `upload`, `file`],
				run: pickFootage,
			},
			{
				id: `remove-footage`,
				label: `remove footage`,
				title: `take footage off the server`,
				icon: `remove-footage`,
				group: `track`,
				words: [`delete`, `video`, `file`, `room`],
				off: spare().length === 0 && `all of it is on this disc`,
				run: () => choose(`footage`),
			},
		]
	}

	const playerCommands = (): BarCommand[] => [
		...WAYS.map((way) => ({
			id: `steer-${way}`,
			label: way,
			group: `remote`,
			role: way,
			run: () => steer(way),
		})),
		{
			id: `ok`,
			label: `ok`,
			group: `remote`,
			keys: [`Enter`, ` `],
			run: enter,
		},
		{
			id: `to-menu`,
			label: `menu`,
			group: `remote`,
			keys: [`m`],
			icon: `list`,
			run: toMenu,
		},
		{
			id: `subtitles`,
			label: `subtitles`,
			group: `remote`,
			keys: [`t`],
			icon: `subtitles`,
			on: getPlayer().subtitles,
			run: toggleSubtitles,
		},
		{
			id: `chapter-before`,
			label: `chapter before`,
			group: `remote`,
			keys: [`,`],
			icon: `skip-back`,
			off: getPlayer().track === undefined && `no track is on`,
			run: () => skip(-1),
		},
		{
			id: `next-chapter`,
			label: `next chapter`,
			group: `remote`,
			keys: [`.`],
			icon: `skip-forward`,
			off: getPlayer().track === undefined && `no track is on`,
			run: () => skip(1),
		},
	]

	const burnCommands = (): BarCommand[] => [
		{
			id: `burn`,
			label: `burn`,
			title: `burn the image in hand`,
			icon: `flame`,
			group: `burning`,
			keys: [`b`],
			off: noBurn(),
			run: () => {
				const [only, ...others] = openDrives()
				if (only !== undefined && others.length === 0) burnIn(only.id)
				else choose(`drive`)
			},
		},
		{
			id: `add-image`,
			label: `add image`,
			title: `bring an image that was made somewhere else`,
			icon: `add-image`,
			group: `burning`,
			keys: [`i`],
			words: [`iso`, `img`, `upload`, `file`],
			run: pickImages,
		},
		{
			id: `add-folder`,
			label: `add folder`,
			title: `make an image with a folder's files on it`,
			icon: `add-folder`,
			group: `burning`,
			keys: [`f`],
			words: [`data`, `files`, `windows`, `upload`],
			run: pickFolder,
		},
	]
	/** Why nothing can be burned now, if nothing can. */
	const noBurn = (): string | false => {
		const pressing = getPressing()
		const press = getPress()
		if (pressing === undefined || press === undefined)
			return `there is no image to burn`
		if (pressing.state !== `ready`) return `the image is not ready`
		const whys = press.drives.map((drive) => whyNotHere(drive as Drive, press))
		if (whys.length === 0) return `there is no drive`
		return whys.includes(undefined) ? false : whys[0]!
	}

	const commands = (): BarCommand[] => [
		...{
			menus: menuCommands,
			tracks: trackCommands,
			player: playerCommands,
			burning: burnCommands,
		}[getView()](),
		{
			id: `undo`,
			label: `undo`,
			role: `undo`,
			icon: `undo`,
			group: `disc`,
			off: getHistory().past.length === 0 && `nothing to undo`,
			run: undo,
		},
		{
			id: `redo`,
			label: `redo`,
			role: `redo`,
			icon: `redo`,
			group: `disc`,
			off: getHistory().future.length === 0 && `nothing to redo`,
			run: redo,
		},
		{
			id: `press`,
			label: `press`,
			title: `make an image of the disc`,
			icon: `press`,
			group: `disc`,
			keys: [`y`],
			off:
				(getPress() === undefined && `the server has not answered`) ||
				(getPress()!.missing.length > 0 && `the server is missing a program`) ||
				(getFaults().some(({ kind }) => kind === `danger`) &&
					`something has to be fixed first`) ||
				(getDrawing() !== undefined && `it is being drawn`),
			run: () => {
				deskViews.show(`burning`)
				pressDisc()
			},
		},
		{
			id: `discs`,
			label: `discs`,
			title: `open another disc, or a new one`,
			icon: `disc`,
			group: `disc`,
			...(getView() === `tracks` ? {} : { keys: [`o`] }),
			run: () => choose(`disc`),
		},
		{
			id: `name-disc`,
			label: `name disc`,
			icon: `tag`,
			group: `disc`,
			words: [`rename`],
			run: () => name(`disc`, getDisc()?.name ?? ``),
		},
		{
			id: `shape`,
			label: `shape`,
			title: `make the menus wide or square`,
			icon: `aspect-ratio`,
			group: `disc`,
			words: [`aspect`, `widescreen`, `16:9`, `4:3`],
			run: () => choose(`shape`),
		},
		{
			id: `forget-disc`,
			label: `throw out`,
			title: `throw this disc out`,
			icon: `throw-out`,
			group: `disc`,
			words: [`delete`],
			run: () => choose(`forget`),
		},
	]

	/** Discs by their names. Two of one name are told apart by a figure. */
	const discs = (): [string, string][] => {
		const seen = new Map<string, number>()
		return (getPress()?.discs ?? []).map(({ id, name: called }) => {
			const times = (seen.get(called) ?? 0) + 1
			seen.set(called, times)
			return [times === 1 ? called : `${called} (${times})`, id]
		})
	}
	/** Footage that this disc has no use for. */
	const spare = (): Footage[] =>
		((getPress()?.footage ?? []) as Footage[]).filter(
			({ id }) => !getDisc()?.tracks.some(({ footage }) => footage === id),
		)
	const drives = (): [string, string][] => {
		const pressing = getPressing()
		const press = getPress()
		if (pressing === undefined || press === undefined) return []
		return press.drives
			.filter((drive) => whyNotHere(drive as Drive, press) === undefined)
			.map(({ host, id, name: called }) => [`${called}, ${host}`, id])
	}
	const choice = (): BarChoice | undefined => {
		const leave = (): void => choose(undefined)
		if (getKeeping() === `elsewhere`)
			return {
				label: `this disc was changed somewhere else`,
				options: [`take theirs`, `keep mine`],
				onPick: (option) => settle(option === `keep mine` ? `mine` : `theirs`),
				onLeave: () => {},
			}
		switch (getChoosing()) {
			case `align`:
				return {
					label: `align`,
					options: ALIGNMENTS,
					onPick: (how) => {
						align(how as Alignment)
						leave()
					},
					onLeave: leave,
				}
			case `disc`:
				return {
					label: `open`,
					options: [...discs().map(([called]) => called), NEW],
					current: discs().find(([, id]) => id === getDisc()?.id)?.[0],
					onPick: (option) => {
						const id = discs().find(([called]) => called === option)?.[1]
						if (id === undefined) newDisc()
						else attempt(openDisc(id))
						leave()
					},
					onLeave: leave,
				}
			case `drive`:
				return {
					label: `burn ${getPressing()?.name ?? ``} in`,
					options: drives().map(([called]) => called),
					onPick: (option) => {
						const id = drives().find(([called]) => called === option)?.[1]
						if (id !== undefined) burnIn(id)
						leave()
					},
					onLeave: leave,
				}
			case `footage`:
				return {
					label: `remove`,
					options: [...new Set(spare().map(({ name: called }) => called))],
					onPick: (option) => {
						const footage = spare().find(
							({ name: called }) => called === option,
						)
						if (footage !== undefined)
							attempt(ask(`/api/footage/${footage.id}`, `DELETE`))
						leave()
					},
					onLeave: leave,
				}
			case `shape`:
				return {
					label: `shape`,
					options: [`wide`, `square`],
					current: getDisc()?.shape,
					onPick: (shape) => {
						reshape(shape as Disc[`shape`])
						leave()
					},
					onLeave: leave,
				}
			case `forget`:
				return {
					label: `throw out ${getDisc()?.name ?? ``}? its footage stays`,
					options: [`throw out`, `keep it`],
					onPick: (option) => {
						leave()
						const id = getDisc()?.id
						if (option !== `throw out` || id === undefined) return
						attempt(ask(`/api/discs/${id}`, `DELETE`).then(openLast))
					},
					onLeave: leave,
				}
			default:
				return undefined
		}
	}

	const naming = (): BarAsk | undefined => {
		const now = getNaming() as Naming | undefined
		if (now === undefined) return undefined
		return {
			label: `name`,
			placeholder: `what it is called`,
			value: now.value,
			onInput: (value) => setNaming({ ...now, value }),
			onEnd: (keep) => {
				setNaming(undefined)
				const value = now.value.trim()
				if (keep && value !== ``) rename(now.what, value)
			},
		}
	}
	const rename = (what: Naming[`what`], value: string): void => {
		const [item] = getHeld()
		if (what === `disc`)
			edit(`named the disc`, undefined, (disc) => ({ ...disc, name: value }))
		else if (item !== undefined) editItem(item, `named`, { name: value })
		letGo()
	}
	const acts = (): string[] => {
		switch (getView()) {
			case `menus`:
				return getHeld().length === 0
					? [`footage`, `words`, `undo`]
					: [`enter`, `remove`, `undo`]
			case `tracks`:
				return [`play`, `subtitle`, `add-footage`]
			default:
				// These two have their buttons on the page.
				return []
		}
	}
	const hints = () => {
		switch (getView()) {
			case `menus`:
				return [`words`, `footage`, `group`, `grid`, `undo`, turning()]
			case `tracks`:
				return [`play`, `mark`, `subtitle`, `add-footage`, `undo`, turning()]
			case `player`:
				return [`ok`, `to-menu`, `subtitles`, turning()]
			default:
				return [`press`, `burn`, `add-image`, `add-folder`, `discs`, turning()]
		}
	}

	return (
		<disc-press
			class={css.class}
			onDragOver={(event) => {
				event.preventDefault()
			}}
			onDrop={(event) => {
				event.preventDefault()
				const took = event.dataTransfer && takeDrop(event.dataTransfer)
				if (took === `image`) deskViews.show(`burning`)
				if (took !== `footage`) return
				deskViews.show(`tracks`)
				bringPart(`tracks`, `footage`)
			}}
		>
			<DeskFrame
				title="disc press"
				views={deskViews}
				said={<DiscName />}
				commands={commands()}
				hints={hints()}
				acts={acts()}
				hotbar={[
					`words`,
					`block`,
					`footage`,
					`backdrop`,
					`group`,
					`align`,
					`press`,
				]}
				choice={choice()}
				ask={naming()}
			>
				{getView() === `menus` ? <MenuBench /> : null}
				{getView() === `tracks` ? <TrackBench /> : null}
				{getView() === `player` ? <DiscPlayer /> : null}
				{getView() === `burning` ? <BurnBench /> : null}
			</DeskFrame>
		</disc-press>
	)
}
