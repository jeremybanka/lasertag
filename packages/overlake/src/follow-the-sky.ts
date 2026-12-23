import type { Loadable, Silo } from "atom.io"
import { getState, resetState, setState, subscribe } from "atom.io"

import { accentSelector } from "./state/accent.ts"
import {
	locationAtom,
	schemePreferenceAtom,
	skyClockAtom,
	skyPaletteSelector,
	skyPlaceOf,
	skyReportAtoms,
} from "./state/sky.ts"

export type FollowTheSkyOptions = {
	/** Where to put `data-palette` and `data-accent`. The root element, unless named. */
	element?: HTMLElement
	/**
	 * Whether to ask the browser where the person is. It asks for permission
	 * the first time, so a page may rather wait for a gesture, or set
	 * `locationAtom` from what it already knows.
	 */
	locate?: boolean
	/** The application's own `Silo`, if its sky is not in atom.io's own store. */
	store?: Pick<Silo, `getState` | `resetState` | `setState` | `subscribe`>
}

/** How often the sky checks the hour. */
const CLOCK_MS = 60 * 1000
/** How often the sky asks about the weather again. */
const WEATHER_MS = 30 * 60 * 1000

/** Where to put the accent, and the store it is chosen in. */
export type FollowTheAccentOptions = Pick<
	FollowTheSkyOptions,
	`element` | `store`
>

/**
 * Puts the accent the person chose on the page as `data-accent`, or the
 * moon's until they choose, and returns a function that stops. `followTheSky`
 * does this too: it is for a page that names its own `data-palette`.
 */
export function followTheAccent(
	options: FollowTheAccentOptions = {},
): () => void {
	const element = options.element ?? document.documentElement
	const store = options.store ?? { getState, resetState, setState, subscribe }
	const paint = (name: string) => {
		if (element.dataset[`accent`] === name) return
		if (element.dataset[`accent`] === undefined) {
			element.dataset[`accent`] = name
			return
		}
		// A sky fades into the next, but an accent somebody chose is there at
		// once: the change is made, and seen by the page, with no transition.
		const { transitionDuration } = element.style
		element.style.transitionDuration = `0s`
		element.dataset[`accent`] = name
		void getComputedStyle(element).transitionDuration
		element.style.transitionDuration = transitionDuration
	}
	paint(store.getState(accentSelector))
	return store.subscribe(accentSelector, ({ newValue }) => {
		paint(newValue)
	})
}

/**
 * Keeps the page's sky palette in step with the person's preference, the
 * hour and the weather, and its accent with the one they chose or with the
 * moon, and returns a function that stops.
 *
 * Until the weather is known the page is cloudy; until the sun is, it is
 * night, or day when the person prefers light. When they change their
 * preference, or the sun moves into the next part of the day, the palette
 * fades into the next over `--duration-sky`.
 */
export function followTheSky(options: FollowTheSkyOptions = {}): () => void {
	const element = options.element ?? document.documentElement
	const store = options.store ?? { getState, resetState, setState, subscribe }
	const stops: (() => void)[] = []

	const light = matchMedia(`(prefers-color-scheme: light)`)
	const dark = matchMedia(`(prefers-color-scheme: dark)`)
	const prefer = () => {
		store.setState(
			schemePreferenceAtom,
			dark.matches ? `dark` : light.matches ? `light` : null,
		)
	}
	prefer()
	for (const query of [light, dark]) {
		query.addEventListener(`change`, prefer)
		stops.push(() => query.removeEventListener(`change`, prefer))
	}

	const tick = () => store.setState(skyClockAtom, Date.now())
	tick()
	const clock = setInterval(tick, CLOCK_MS)
	const weather = setInterval(() => {
		const location = store.getState(locationAtom)
		if (location !== null)
			store.resetState(skyReportAtoms, skyPlaceOf(location))
	}, WEATHER_MS)
	stops.push(
		() => clearInterval(clock),
		() => clearInterval(weather),
	)

	if (options.locate && `geolocation` in navigator) {
		let stopped = false
		stops.push(() => (stopped = true))
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				if (stopped) return
				store.setState(locationAtom, {
					latitude: coords.latitude,
					longitude: coords.longitude,
				})
			},
			// Refused or unavailable: the sky stays as it is.
			() => {},
			{ enableHighAccuracy: false, maximumAge: WEATHER_MS },
		)
	}

	// A pending palette leaves the page as it is until the sky settles.
	const paint = (palette: Loadable<string>) => {
		if (palette instanceof Promise) return
		if (element.dataset[`palette`] !== palette) {
			element.dataset[`palette`] = palette
		}
	}
	stops.push(
		store.subscribe(skyPaletteSelector, ({ newValue }) => paint(newValue)),
	)
	paint(store.getState(skyPaletteSelector))

	stops.push(followTheAccent({ element, store }))

	return () => {
		for (const stop of stops.splice(0)) stop()
	}
}
