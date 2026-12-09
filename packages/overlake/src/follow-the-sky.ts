import type { Loadable } from "atom.io"
import { getState, setState, subscribe } from "atom.io"

import {
	locationAtom,
	schemePreferenceAtom,
	skyClockAtom,
	skyPaletteSelector,
	weatherRefreshAtom,
} from "./state/sky.ts"

export type FollowTheSkyOptions = {
	/** Where to put `data-palette`. The root element, unless named. */
	element?: HTMLElement
	/**
	 * Whether to ask the browser where the person is. It asks for permission
	 * the first time, so a page may rather wait for a gesture, or set
	 * `locationAtom` from what it already knows.
	 */
	locate?: boolean
}

/** How often the sky checks the hour. */
const CLOCK_MS = 60 * 1000
/** How often the sky asks about the weather again. */
const WEATHER_MS = 30 * 60 * 1000

/**
 * Keeps the page's sky palette in step with the person's preference, the
 * hour and the weather, and returns a function that stops.
 *
 * Until the weather is known the page is cloudy; until the sun is, it is
 * night, or day when the person prefers light. When they change their
 * preference, or the sun moves into the next part of the day, the palette
 * fades into the next over `--duration-sky`.
 */
export function followTheSky(options: FollowTheSkyOptions = {}): () => void {
	const element = options.element ?? document.documentElement
	const stops: (() => void)[] = []

	const light = matchMedia(`(prefers-color-scheme: light)`)
	const dark = matchMedia(`(prefers-color-scheme: dark)`)
	const prefer = () => {
		setState(
			schemePreferenceAtom,
			dark.matches ? `dark` : light.matches ? `light` : null,
		)
	}
	prefer()
	for (const query of [light, dark]) {
		query.addEventListener(`change`, prefer)
		stops.push(() => query.removeEventListener(`change`, prefer))
	}

	setState(skyClockAtom, Date.now())
	const clock = setInterval(() => setState(skyClockAtom, Date.now()), CLOCK_MS)
	const weather = setInterval(
		() => setState(weatherRefreshAtom, (count) => count + 1),
		WEATHER_MS,
	)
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
				setState(locationAtom, {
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
	stops.push(subscribe(skyPaletteSelector, ({ newValue }) => paint(newValue)))
	paint(getState(skyPaletteSelector))

	return () => {
		for (const stop of stops.splice(0)) stop()
	}
}
