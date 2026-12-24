import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { ListPicker } from "../src/ListPicker.tsx"
import { DAYPARTS, SKY_CONDITIONS } from "../src/sky.ts"
import css from "./FourSkies.module.css"
import { weatherOfPlatesAtom } from "./plate-state.ts"
import { ScreenSketch } from "./ScreenSketch.tsx"
import { StillSky } from "./StillSky.tsx"

/** One screen, at four times of a day in whatever weather is chosen. */
export function FourSkies(): SpaElement {
	const getWeather = useGetter(weatherOfPlatesAtom)
	const setWeather = useSetter(weatherOfPlatesAtom)
	return (
		<four-skies class={css.class}>
			<skies-row>
				{DAYPARTS.map((daypart) => (
					<StillSky key={daypart} example={`skylights/${daypart}`}>
						<ScreenSketch
							palette={`${getWeather()}-${daypart}`}
							lights={[{ x: [0.68, 0.88] }]}
							words="left"
							title={daypart}
							note="Four trains an hour, all of them on time."
						/>
					</StillSky>
				))}
			</skies-row>
			<ListPicker
				header="The weather"
				items={[...SKY_CONDITIONS]}
				onChange={(_, at) => {
					setWeather(SKY_CONDITIONS[at]!)
				}}
			/>
		</four-skies>
	)
}
