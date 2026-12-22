import { DAYPARTS, SKY_CONDITIONS } from "../src/sky.ts"
import type { Edge } from "./geometry.ts"
import { edgesMet, glass, toPath } from "./geometry.ts"
import { ROUND, ROUNDS } from "./rounds.ts"
import type { Card, Scene, Settings } from "./scene.ts"
import { DEPTHS, GRAINS, knobValue, mountScene, openingsOf } from "./scene.ts"
import type { Family } from "./sigils.ts"
import { firMask, seedOf, sigilMask } from "./sigils.ts"
import type { Answer, Saved } from "./store.ts"
import { load, save } from "./store.ts"

function find<Found extends HTMLElement>(id: string): Found {
	return document.getElementById(id) as Found
}

const stage = find(`stage`)
const comment = find<HTMLFormElement>(`comment`)
const note = find<HTMLTextAreaElement>(`note`)
const overview = find(`overview`)
const help = find(`help`)
const toast = find<HTMLOutputElement>(`toast`)

const query = new URLSearchParams(location.search)
const picks = query.has("picks") && ROUND.picks
const CARDS = picks
	? ROUND.cards.filter((item) => picks.includes(item.id))
	: ROUND.cards
/** A judged round is looked through, not judged again. */
const RECORD = ROUND.record !== undefined

const saved: Saved = await load()
let index = Math.max(
	0,
	CARDS.findIndex(({ id }) => id === (query.get(`card`) ?? saved.current)),
)
/** Where each card was left, for going back to it. */
const settings = new Map<string, Settings>()
let scene: Scene | undefined

const card = () => CARDS[index] as Card
const fresh = (of: Card): Settings => ({ ...of.start, knobs: {} })

function settingsOf(of: Card): Settings {
	let found = settings.get(of.id)
	if (!found) {
		const kept = saved.answers[of.id]?.settings
		found = kept ? { ...kept, knobs: { ...kept.knobs } } : fresh(of)
		settings.set(of.id, found)
	}
	return found
}

function say(text: string): void {
	toast.textContent = text
	toast.classList.remove(`shown`)
	toast.getBoundingClientRect()
	toast.classList.add(`shown`)
}

function store(): void {
	if (RECORD) return
	saved.current = card().id
	void save(saved).then((kept) => {
		document.body.classList.toggle(`unsaved`, !kept)
	})
}

function answer(): Answer {
	const id = card().id
	saved.answers[id] ??= {
		verdict: null,
		note: ``,
		settings: settingsOf(card()),
	}
	return saved.answers[id]
}

// Moving through the deck

const REDUCED = matchMedia(`(prefers-reduced-motion: reduce)`)

function show(
	next: number,
	way: `back` | `left` | `none` | `right` | `skip`,
): void {
	giveKeys(false)
	const leaving = scene
	index = next
	if (leaving && !RECORD && location.protocol.startsWith("http")) {
		const url = new URL(location.href)
		url.searchParams.set("card", card().id)
		url.searchParams.delete("overview")
		history.replaceState(null, "", url)
	}
	scene = mountScene(card(), settingsOf(card()), stage)
	find(`reading`).textContent = ``
	const mounted = scene
	mounted.watch?.((reading) => {
		if (scene === mounted) find(`reading`).textContent = reading
	})
	if (leaving) {
		if (way === `none` || REDUCED.matches) {
			leaving.dispose()
		} else {
			const to = { left: `-115%`, right: `115%`, skip: `-60%`, back: `60%` }[
				way
			]
			const turn = way === `left` ? -7 : way === `right` ? 7 : 0
			leaving.element.style.zIndex = `2`
			void leaving.element
				.animate(
					[
						{ transform: `none`, opacity: 1 },
						{
							transform: `translateX(${to}) rotate(${turn}deg)`,
							opacity: turn ? 1 : 0,
						},
					],
					{
						duration: turn ? 260 : 160,
						easing: `cubic-bezier(.5,0,.9,.5)`,
						fill: `forwards`,
					},
				)
				.finished.finally(leaving.dispose)
		}
	}
	render()
	if (leaving) store()
}

function judge(verdict: `dislike` | `like`): void {
	if (RECORD) return
	const given = answer()
	given.verdict = verdict
	const now = settingsOf(card())
	given.settings = { ...now, knobs: { ...now.knobs } }
	if (index === CARDS.length - 1) {
		store()
		render()
		openOverview()
		return
	}
	show(index + 1, verdict === `like` ? `right` : `left`)
}

function back(): void {
	if (index > 0) show(index - 1, `back`)
	else say(`This is the first one`)
}

function skip(): void {
	if (index < CARDS.length - 1) show(index + 1, `skip`)
	else openOverview()
}

// Comments

function openComment(): void {
	if (RECORD) return skip()
	giveKeys(false)
	note.value = saved.answers[card().id]?.note ?? ``
	find(`comment-title`).textContent = card().title
	comment.hidden = false
	note.focus()
	note.setSelectionRange(note.value.length, note.value.length)
}

function closeComment(): void {
	const text = note.value.trim()
	if (text || saved.answers[card().id]) {
		const given = answer()
		given.note = text
		if (!given.verdict && !text) delete saved.answers[card().id]
	}
	comment.hidden = true
	note.blur()
	store()
	render()
}

// Tweaks

function change(edit: (now: Settings) => void): void {
	const now = settingsOf(card())
	edit(now)
	scene?.update(now)
	render()
}

function after<Item>(items: readonly Item[], item: Item): Item {
	return items[(items.indexOf(item) + 1) % items.length] as Item
}

/** Turns the card's first knob by a step, or several. */
function nudge(steps: number): void {
	const [found] = Object.entries(card().knobs ?? {})
	if (!found || !scene?.watch) return
	const [name, { min, max, step }] = found
	change((now) => {
		const next = knobValue(card(), now, name) + steps * step
		now.knobs[name] = Number(Math.min(max, Math.max(min, next)).toFixed(3))
	})
}

/** The library as it is now, for as long as the key or button is down. */
function compare(on: boolean): void {
	if (!scene?.compare) return
	scene.compare(on)
	stage.dataset[`held`] = heldName()
	document.body.classList.toggle(`comparing`, on)
}

const turns = {
	r: () =>
		change((now) => {
			now.seed = (now.seed * 31 + 17) % 997
		}),
	g: () => change((now) => (now.grain = after(GRAINS, now.grain))),
	w: () =>
		!card().fixed &&
		change((now) => (now.condition = after(SKY_CONDITIONS, now.condition))),
	t: () =>
		!card().fixed &&
		change((now) => (now.daypart = after(DAYPARTS, now.daypart))),
	s: () => change((now) => (now.depth = after(DEPTHS, now.depth))),
	z: () => {
		settings.set(card().id, fresh(card()))
		scene?.update(settingsOf(card()))
		render()
		say(`Back to how it was dealt`)
	},
}

// Whose keys they are

/** The key that hands the keys over, and back: no sample has a use for it. */
const HAND_OVER = `\\`
let sampleHasKeys = false

function giveKeys(on: boolean): void {
	if (on === sampleHasKeys || (on && scene?.give === undefined)) return
	sampleHasKeys = on
	document.body.classList.toggle(`sample-has-keys`, on)
	scene?.give?.(on)
	render()
}

// The bar

function button(
	key: string,
	label: string,
	act: () => void,
	kind = ``,
): HTMLElement {
	const made = document.createElement(`button`)
	made.type = `button`
	made.className = kind
	made.innerHTML = `<kbd>${key}</kbd><span></span>`
	;(made.lastElementChild as HTMLElement).textContent = label
	made.addEventListener(`click`, () => {
		made.blur()
		act()
	})
	return made
}

/** What holding the key shows. */
function heldName(): string {
	return scene?.held ?? `as it is now`
}

function holdButton(): HTMLElement {
	const made = button(`Space`, `compare`, () => {})
	made.title = `Hold to see it ${heldName()}`
	made.addEventListener(`pointerdown`, (event) => {
		made.setPointerCapture(event.pointerId)
		compare(true)
	})
	for (const end of [`pointerup`, `pointercancel`] as const)
		made.addEventListener(end, () => compare(false))
	const holder = document.createElement(`span`)
	const says = document.createElement(`small`)
	says.textContent = heldName()
	holder.className = `held`
	holder.append(made, says)
	return holder
}

const GRAIN_NAMES = {
	both: `both`,
	ground: `ground`,
	sky: `sky`,
	none: `none`,
}

function render(): void {
	const now = card()
	const set = settingsOf(now)
	const given = saved.answers[now.id]
	const suitCards = CARDS.filter(({ suit }) => suit === now.suit)
	find(`where`).textContent =
		`${index + 1} of ${CARDS.length} · ${now.suit} ${suitCards.indexOf(now) + 1}/${suitCards.length}`
	find(`title`).textContent = now.title
	find(`look`).textContent = now.look

	const [no, yes] = saved.swapped ? [`V`, `C`] : [`C`, `V`]
	const dislike = button(
		no,
		`No`,
		() => judge(`dislike`),
		`no ${given?.verdict === `dislike` ? `given` : ``}`,
	)
	const like = button(
		yes,
		`Yes`,
		() => judge(`like`),
		`yes ${given?.verdict === `like` ? `given` : ``}`,
	)
	if (RECORD) {
		const said = document.createElement(`p`)
		said.className = `said ${given?.verdict ?? ``}`
		said.innerHTML = `<b>${given?.verdict === `like` ? `Yes` : given?.verdict === `dislike` ? `No` : `Not judged`}</b><q></q>`
		const words = said.lastElementChild as HTMLElement
		words.textContent = given?.note ?? ``
		words.hidden = !given?.note
		find(`verdict`).replaceChildren(
			button(`←`, `Back`, back),
			said,
			button(`→`, `Next`, skip),
		)
	} else
		find(`verdict`).replaceChildren(
			button(`X`, `Back`, back),
			...(saved.swapped ? [like, dislike] : [dislike, like]),
			button(
				`Enter`,
				given?.note ? `Edit note` : `Note`,
				openComment,
				given?.note ? `noted` : ``,
			),
		)

	const hasSky =
		now.openings !== undefined || (now.over ?? ``).includes(`data-window`)
	find(`states`).replaceChildren(
		...(now.topo ||
		now.firs ||
		now.id.startsWith("fir-") ||
		/data-(sigil|fir|seed)/.test(now.over ?? ``)
			? [button(`R`, `new seed`, turns.r)]
			: []),
		button(`G`, `grain: ${GRAIN_NAMES[set.grain]}`, turns.g),
		...(now.fixed
			? []
			: [
					button(`W`, set.condition.replace(`-`, ` `), turns.w),
					button(`T`, set.daypart, turns.t),
				]),
		...(scene?.compare ? [holdButton()] : []),
		...(hasSky ? [button(`S`, `sky: ${set.depth}`, turns.s)] : []),
		button(`Z`, `reset`, turns.z),
		...(scene?.give
			? [
					button(
						HAND_OVER,
						sampleHasKeys ? `keys: sample` : `keys: deck`,
						() => {
							giveKeys(!sampleHasKeys)
						},
						`hand-over`,
					),
				]
			: []),
		button(`O`, `overview`, openOverview),
		button(`?`, `keys`, openHelp),
	)

	const knobs = find(`knobs`)
	if (
		knobs.dataset[`card`] !== now.id ||
		!knobs.contains(document.activeElement)
	) {
		knobs.dataset[`card`] = now.id
		knobs.replaceChildren(
			...Object.entries(now.knobs ?? {}).map(([name, knob]) => {
				const label = document.createElement(`label`)
				label.textContent = knob.label
				const output = document.createElement("output")
				const input = document.createElement(`input`)
				Object.assign(input, {
					type: `range`,
					min: knob.min,
					max: knob.max,
					step: knob.step,
				})
				input.value = String(knobValue(now, set, name))
				output.value = input.value
				input.addEventListener("input", () => {
					output.value = input.value
				})
				input.addEventListener(`input`, () =>
					change((next) => {
						next.knobs[name] = input.valueAsNumber
					}),
				)
				input.addEventListener(`change`, () => input.blur())
				label.append(input)
				if (now.mount) label.append(output)
				return label
			}),
		)
	}

	find(`ticks`).replaceChildren(
		...CARDS.map((each, i) => {
			const tick = document.createElement(`li`)
			tick.className = [
				saved.answers[each.id]?.verdict ?? ``,
				i === index ? `here` : ``,
				i > 0 && CARDS[i - 1]?.suit !== each.suit ? `first` : ``,
			].join(` `)
			tick.title = each.title
			tick.addEventListener(`click`, () => show(i, `none`))
			return tick
		}),
	)
}

// Overview

/** The verdicts as text to paste into a chat. */
function report(): string {
	const lines = [`# Overlake moodboard, round ${ROUND.id}`]
	for (const verdict of [`like`, `dislike`, null] as const) {
		const found = CARDS.filter(
			({ id }) => (saved.answers[id]?.verdict ?? null) === verdict,
		)
		const heading =
			verdict === `like` ? `Yes` : verdict === `dislike` ? `No` : `Not judged`
		lines.push(``, `## ${heading} (${found.length})`)
		for (const each of found) {
			const given = saved.answers[each.id]
			const set = given?.settings
			const changed = set
				? [
						...([`condition`, `daypart`, `depth`, `grain`, `seed`] as const)
							.filter((key) => set[key] !== each.start[key])
							.map((key) => `${key} ${set[key]}`),
						...(set.text === undefined ? [] : [set.text]),
						...Object.entries(set.knobs).map(
							([key, value]) => `${each.knobs?.[key]?.label ?? key} ${value}`,
						),
					]
				: []
			lines.push(
				`- ${each.suit}: ${each.title}${changed.length ? ` [set to: ${changed.join(`, `)}]` : ``}${given?.note ? `: ${given.note.replaceAll(`\n`, ` `)}` : ``}`,
			)
		}
	}
	return lines.join(`\n`)
}

function sketch(of: Card): string {
	const size = { w: 1440, h: 800 }
	const path = toPath(openingsOf(of, settingsOf(of), size).map(glass))
	return `<svg viewBox="0 0 1440 800" aria-hidden="true"><path d="${path}"/></svg>`
}

/** The first sign or decal on a card, to stand for it where it has no window. */
function emblem(of: Card): string {
	const holder = document.createElement(`template`)
	holder.innerHTML = of.over ?? ``
	const sign = holder.content.querySelector<HTMLElement>(
		`[data-sigil], [data-fir]`,
	)
	if (!sign) return ``
	const { sigil, seed, family, cells, ink, turned, fir } = sign.dataset
	const own = (sigil ? seedOf(sigil) : Number(seed ?? 0)) + of.start.seed * 101
	const set = (name: string, given: string | undefined) =>
		of.knobs?.[name]?.value ?? (given === undefined ? undefined : Number(given))
	const mask =
		fir === undefined
			? sigilMask({
					seed: own,
					family: family as Family | undefined,
					cells: set(`cells`, cells),
					ink: set(`ink`, ink),
					turned: turned !== undefined,
				})
			: firMask(own, set(`cells`, cells) ?? 60, set(`boughs`, undefined) ?? 1)
	return `<i class="emblem" ${fir === undefined ? `` : `data-fir`} style="--sign:${mask.replaceAll(`'`, `%27`).replaceAll(`"`, `'`)}"></i>`
}

function openOverview(): void {
	giveKeys(false)
	scene?.cover?.(true)
	const count = (verdict: string) =>
		CARDS.filter((each) => saved.answers[each.id]?.verdict === verdict).length
	overview.innerHTML = `<header><p>Round ${ROUND.id} · ${ROUND.date} · ${CARDS.length} samples</p><h2>${ROUND.title}${picks ? " · shortlist" : ""}</h2><p>${count(`like`)} yes, ${count(`dislike`)} no${RECORD ? `` : `, ${CARDS.length - count(`like`) - count(`dislike`)} to go`}</p><p class="acts"></p></header>`
	overview.querySelector(`.acts`)?.append(
		button(`O`, `the deck`, closePanels),
		button(`Y`, `copy results`, copy),
		...ROUNDS.filter(({ id }) => id !== ROUND.id).map(({ id }) =>
			button(String(id), `round ${id}`, () => {
				location.search = `?round=${id}`
			}),
		),
	)
	const presentations = document.createElement("p")
	presentations.className = "acts"
	for (const round of ROUNDS.filter((r) => r.picks)) {
		const pick = document.createElement("a")
		pick.href = `?round=${round.id}&picks`
		pick.textContent = `shortlist ${round.id}`
		presentations.append(pick)
		if (location.protocol.startsWith("http")) {
			const archive = document.createElement("a")
			archive.href = `./rounds/${round.id}/index.html`
			archive.textContent = `original ${round.id} ↗`
			archive.target = "_blank"
			presentations.append(archive)
		}
	}
	if (picks) {
		const all = document.createElement("a")
		all.href = "?round=" + ROUND.id
		all.textContent = "All samples"
		presentations.append(all)
	}
	overview.querySelector("header")?.append(presentations)
	for (const suit of new Set(CARDS.map((each) => each.suit))) {
		const group = document.createElement(`section`)
		group.innerHTML = `<h3>${suit}</h3>`
		const items = document.createElement(`ul`)
		for (const each of CARDS.filter((one) => one.suit === suit)) {
			const given = saved.answers[each.id]
			const item = document.createElement(`li`)
			item.className = given?.verdict ?? ``
			item.innerHTML = `<button type="button">${sketch(each)}${each.openings ? `` : emblem(each)}<b>${each.title}</b><span>${given?.verdict === `like` ? `yes` : given?.verdict === `dislike` ? `no` : ``}</span><em></em></button>`
			if (each.sketch)
				item.querySelector("svg")?.replaceWith(each.sketch(settingsOf(each)))
			const words = item.querySelector(`em`)
			if (words) words.textContent = given?.note ?? ``
			item.firstElementChild?.addEventListener(`click`, () => {
				closePanels()
				show(CARDS.indexOf(each), `none`)
			})
			items.append(item)
		}
		group.append(items)
		overview.append(group)
	}
	help.hidden = true
	overview.hidden = false
}

function copy(): void {
	const text = report()
	// Plain http has no clipboard API, so fall back to the old way.
	const old = () => {
		const area = document.createElement(`textarea`)
		area.value = text
		document.body.append(area)
		area.select()
		const done = document.execCommand(`copy`)
		area.remove()
		say(done ? `Results copied` : `Could not copy`)
	}
	if (navigator.clipboard)
		navigator.clipboard.writeText(text).then(() => say(`Results copied`), old)
	else old()
}

function openHelp(): void {
	giveKeys(false)
	scene?.cover?.(true)
	const [no, yes] = saved.swapped ? [`V`, `C`] : [`C`, `V`]
	help.innerHTML = `<div><h2>${CARDS.length} samples, one key each</h2><dl>
${
	RECORD
		? ``
		: `<dt><kbd>${no}</kbd></dt><dd>No</dd><dt><kbd>${yes}</kbd></dt><dd>Yes</dd>
<dt><kbd>X</kbd></dt><dd>Back to the one before, to change your mind</dd>
<dt><kbd>B</kbd></dt><dd>Skip without judging</dd>
<dt><kbd>Enter</kbd></dt><dd>Write a note; <kbd>Enter</kbd> or <kbd>Esc</kbd> leaves it, and it is kept either way</dd>`
}
<dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Move without judging</dd>
${scene?.compare ? `` : `<dt><kbd>R</kbd></dt><dd>New seed, where there is land, a tree or a sigil</dd>`}
<dt><kbd>G</kbd></dt><dd>Grain: both, ground only, sky only, none</dd>
<dt><kbd>W</kbd> <kbd>T</kbd></dt><dd>Weather, time of day</dd>
${scene?.compare ? `` : `<dt><kbd>S</kbd></dt><dd>How strong the sky is</dd>`}
${
	scene?.compare
		? `<dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Turn the first dial. A yes keeps the setting</dd>
<dt><kbd>Space</kbd></dt><dd>Hold to see it the other way, where there is one</dd>`
		: ``
}
<dt><kbd>Z</kbd></dt><dd>Reset the sample</dd>
${scene?.give ? `<dt><kbd>${HAND_OVER}</kbd></dt><dd>Give the keys to the sample, or take them back</dd>` : ``}
<dt><kbd>H</kbd></dt><dd>Hide this bar, for the whole screen</dd>
<dt><kbd>O</kbd></dt><dd>Overview, and copy the results</dd></dl>
<p class="acts"></p>${RECORD ? `` : `<p>Whatever you have changed on a sample is saved with your answer.</p>`}</div>`
	help.querySelector(`.acts`)?.append(
		button(`Enter`, `start`, closePanels, `yes`),
		...(RECORD
			? []
			: [
					button(`⇄`, `swap keys`, () => {
						saved.swapped = !saved.swapped
						store()
						render()
						openHelp()
					}),
				]),
	)
	overview.hidden = true
	help.hidden = false
}

function closePanels(): void {
	scene?.cover?.(false)
	overview.hidden = true
	help.hidden = true
}

// Keys

note.addEventListener(`keydown`, (event) => {
	event.stopPropagation()
	if (event.isComposing) return
	if (event.key === `Escape` || (event.key === `Enter` && !event.shiftKey)) {
		event.preventDefault()
		closeComment()
	}
})

addEventListener(`keydown`, (event) => {
	// Leave the browser's own shortcuts alone: Ctrl+C is copy, not No.
	if (event.target instanceof HTMLInputElement && event.target.type !== "range")
		return
	if (event.metaKey || event.ctrlKey || event.altKey) return
	if (comment.hidden && help.hidden && overview.hidden) {
		if (event.key === HAND_OVER && scene?.give) {
			event.preventDefault()
			if (!event.repeat) giveKeys(!sampleHasKeys)
			return
		}
		// A press on the bar took the focus from the sample: it goes back.
		if (sampleHasKeys) {
			scene?.give?.(true)
			return
		}
	}
	const dial = { ArrowUp: 1, ArrowDown: -1 }[event.key]
	if (
		dial &&
		comment.hidden &&
		help.hidden &&
		overview.hidden &&
		scene?.watch
	) {
		event.preventDefault()
		return nudge(dial)
	}
	if (event.key === ` ` && scene?.compare && help.hidden && overview.hidden) {
		if (!comment.hidden) return
		event.preventDefault()
		if (!event.repeat) compare(true)
		return
	}
	if (event.repeat) return
	if (event.key === "Enter" && event.target instanceof HTMLButtonElement) return
	if (event.target instanceof HTMLInputElement && event.key.startsWith("Arrow"))
		return
	if (!comment.hidden) return
	const key = event.key.toLowerCase()
	if (!help.hidden) {
		if ([`enter`, `escape`, `?`, ` `].includes(key)) {
			event.preventDefault()
			closePanels()
		}
		return
	}
	if (!overview.hidden) {
		if (key === `o` || key === `escape` || key === `x`) closePanels()
		if (key === `y`) copy()
		const other = ROUNDS.find(({ id }) => String(id) === key)
		if (other && other !== ROUND) location.search = `?round=${other.id}`
		return
	}
	const [no, yes] = saved.swapped ? [`v`, `c`] : [`c`, `v`]
	const acts: Record<string, () => void> = {
		[no as string]: () => judge(`dislike`),
		[yes as string]: () => judge(`like`),
		x: back,
		b: skip,
		arrowleft: back,
		arrowright: skip,
		enter: openComment,
		o: openOverview,
		"?": openHelp,
		h: () => document.body.classList.toggle(`whole`),
		...turns,
	}
	const act = acts[key]
	if (!act) return
	event.preventDefault()
	act()
})

addEventListener(`keyup`, (event) => {
	if (event.key === ` `) compare(false)
})
addEventListener(`blur`, () => compare(false))

show(index, `none`)
if (RECORD) openOverview()
else if (
	(!card().mount || scene?.compare) &&
	!Object.keys(saved.answers).length
)
	openHelp()
if (query.has(`card`)) closePanels()
if (query.has("overview")) openOverview()

// For checking the deck: which screen edges each card's sky meets, as dealt
// and with every knob at both ends.
Object.assign(window, {
	moodboard: {
		cards: CARDS.map(({ id }) => id),
		edges: (size = { w: 1440, h: 800 }): Record<string, Edge[][]> =>
			Object.fromEntries(
				CARDS.filter((each) => each.openings).map((each) => {
					const tries: Settings[] = [fresh(each)]
					for (const [name, knob] of Object.entries(each.knobs ?? {})) {
						for (const end of [knob.min, knob.max]) {
							tries.push({ ...fresh(each), knobs: { [name]: end } })
						}
					}
					return [
						each.id,
						tries.map((set) => edgesMet(openingsOf(each, set, size), size)),
					]
				}),
			),
	},
})
