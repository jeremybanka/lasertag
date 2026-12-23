import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import css from "./DataChart.module.css"
import { DataTable } from "./DataTable.tsx"
import {
	dataChartAtoms,
	nearestCategory,
	niceTicks,
	SERIES_LIMIT,
	tickTexts,
} from "./state/data-chart.ts"

/** One line, or one set of columns, of a `DataChart`: a value per category. */
export type ChartSeries = { label: string; values: number[] }

const SAID = new Intl.NumberFormat(`en-US`)

/** The series' color: one of the five, then the de-emphasis grey. */
function seriesColor(index: number): { "--series": string } {
	return {
		"--series":
			index < SERIES_LIMIT ? `var(--series-${index + 1})` : `var(--fg-soft-3)`,
	}
}

/** Roughly how wide a line of text is, at a type size of `font` pixels. */
function textWidth(text: string, font: number): number {
	return text.length * font * 0.6
}

/**
 * Columns or lines of figures over a row of categories, such as months. Metro
 * kept charts as flat as everything else: square marks, no boxes or rules
 * but hairline guides, and words in the page's own type.
 *
 * The figures for one category are read out above the plot in large light
 * type, values first: the last category's at rest, and whichever one a finger
 * or the pointer is over, or the arrow keys have reached. The numbers button
 * swaps the plot for a `DataTable` of every figure. Two series or more are
 * named: lines with no more than four at their own ends, where those do not
 * collide, and anything else in a legend under the plot. Never both.
 *
 * Up to five series take their own colors, the same five in the same order
 * every time, each as the sky casts it; a sixth and after are grey. Red, orange and green are left out, as
 * danger is red, a warning is next to orange and success is green. `area` washes the space under
 * each line with its color.
 */
export function DataChart(
	props: ForwardableProps<{
		title: string
		kind: `column` | `line`
		categories: string[]
		series: ChartSeries[]
		categoryLabel?: string
		area?: boolean
		name?: string
		format?: (value: number) => string
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getChart = useGetter(dataChartAtoms, key)
	const setChart = useSetter(dataChartAtoms, key)
	const dispose = useDisposal()
	let observer: ResizeObserver | null = null
	onCleanup(() => {
		observer?.disconnect()
		if (props.name === undefined) dispose(dataChartAtoms, key)
	})

	const say = (value: number | undefined): string =>
		value === undefined ? `–` : (props.format ?? SAID.format)(value)
	const count = (): number => props.categories.length
	const at = (): number => getChart().at ?? Math.max(count() - 1, 0)
	const active = (): boolean => getChart().at !== null
	const many = (): boolean => props.series.length > 1

	const plot = () => {
		const { width, height, font } = getChart()
		const values = props.series.flatMap((series) => series.values)
		const ticks = niceTicks(Math.min(0, ...values), Math.max(0, ...values))
		const texts = tickTexts(ticks)
		const low = ticks[0] ?? 0
		const high = ticks.at(-1) ?? 1
		const ends =
			props.kind === `line` && many() && props.series.length <= 4
				? props.series.map((series, index) => ({
						index,
						label: series.label,
						value: series.values[count() - 1],
					}))
				: []
		const left =
			Math.ceil(Math.max(...texts.map((text) => textWidth(text, font)))) + 8
		const right =
			ends.length > 0
				? Math.ceil(
						Math.max(...ends.map((end) => textWidth(end.label, font))),
					) + 12
				: 4
		const top = Math.ceil(font * 0.6)
		const bottom = Math.ceil(font * 1.8)
		const inner = Math.max(width - left - right, 1)
		const tall = Math.max(height - top - bottom, 1)
		const band = inner / Math.max(count(), 1)
		const x = (index: number): number => left + band * (index + 0.5)
		const y = (value: number): number =>
			top + (tall * (high - value)) / (high - low)
		// Every nth category is named, so the names never run together.
		const widest = Math.max(
			...props.categories.map((category) => textWidth(category, font)),
			1,
		)
		const every = Math.max(Math.ceil((widest + font) / band), 1)
		// Line names go at the lines' ends unless two would overlap.
		const placed = ends
			.filter((end) => end.value !== undefined)
			.map((end) => ({ ...end, y: y(end.value ?? 0) }))
			.sort((a, b) => a.y - b.y)
		const clear = placed.every(
			(end, index) =>
				index === 0 || end.y - (placed[index - 1]?.y ?? 0) >= font * 1.1,
		)
		return {
			ticks,
			texts,
			left,
			right,
			width,
			bottom,
			height,
			band,
			x,
			y,
			every,
			names: clear ? placed : [],
		}
	}

	const columns = (index: number) => {
		const { band, x, y } = plot()
		const gap = 2
		const amount = props.series.length
		const group = Math.min(band * 0.7, amount * 24 + (amount - 1) * gap)
		const each = (group - (amount - 1) * gap) / amount
		return props.series.map((series, place) => {
			const value = series.values[index] ?? 0
			return {
				place,
				x: x(index) - group / 2 + place * (each + gap),
				y: Math.min(y(value), y(0)),
				width: Math.max(each, 0),
				height: Math.abs(y(value) - y(0)),
			}
		})
	}

	const path = (series: ChartSeries): string =>
		series.values
			.slice(0, count())
			.map(
				(value, index) =>
					`${index === 0 ? `M` : `L`}${plot().x(index).toFixed(1)} ${plot().y(value).toFixed(1)}`,
			)
			.join(` `)

	const wash = (series: ChartSeries): string => {
		const { x, y } = plot()
		const shown = series.values.slice(0, count())
		if (shown.length === 0) return ``
		return `${path(series)} L${x(shown.length - 1).toFixed(1)} ${y(0).toFixed(1)} L${x(0).toFixed(1)} ${y(0).toFixed(1)} Z`
	}

	const point = (event: PointerEvent, svg: SVGSVGElement): void => {
		const box = svg.getBoundingClientRect()
		const { left, band } = plot()
		const index = nearestCategory(event.clientX - box.left, left, band, count())
		if (index !== getChart().at) setChart((chart) => ({ ...chart, at: index }))
	}

	return (
		<data-chart class={css.class}>
			<chart-head>
				<span>{props.title}</span>
				<button
					type="button"
					aria-pressed={getChart().table}
					onClick={() => {
						setChart((chart) => ({ ...chart, table: !chart.table }))
					}}
				>
					numbers
				</button>
			</chart-head>
			<chart-readout aria-live="polite">
				<small>{props.categories[at()] ?? ``}</small>
				<ul>
					{props.series.map((series, index) => (
						<li key={index} style={seriesColor(index)}>
							{many() ? <i data-kind={props.kind} /> : null}
							<strong>{say(series.values[at()])}</strong>
							{many() ? <span>{series.label}</span> : null}
						</li>
					))}
				</ul>
			</chart-readout>
			{getChart().table ? (
				<DataTable
					label={props.title}
					columns={[
						{
							key: `category`,
							header: props.categoryLabel ?? `category`,
							text: (row: number) => props.categories[row] ?? ``,
							sortBy: (row: number) => row,
						},
						...props.series.map((series, index) => ({
							key: `series-${index}`,
							header: series.label,
							text: (row: number) => say(series.values[row]),
							sortBy: (row: number) => series.values[row] ?? 0,
							align: `end` as const,
						})),
					]}
					rows={props.categories.map((_, index) => index)}
					rowKey={(row) => String(row)}
				/>
			) : (
				<svg
					role="img"
					tabIndex={0}
					aria-label={`${props.title}. The arrow keys read out each ${props.categoryLabel ?? `category`}.`}
					data-active={active() ? `` : undefined}
					ref={(svg) => {
						observer?.disconnect()
						observer = null
						if (svg === null) return
						const measure = (): void => {
							const box = svg.getBoundingClientRect()
							const font = Number.parseFloat(getComputedStyle(svg).fontSize)
							setChart((chart) =>
								chart.width === box.width &&
								chart.height === box.height &&
								chart.font === font
									? chart
									: { ...chart, width: box.width, height: box.height, font },
							)
						}
						observer = new ResizeObserver(measure)
						observer.observe(svg)
						measure()
					}}
					onPointerMove={(event) => {
						point(event, event.currentTarget)
					}}
					onPointerDown={(event) => {
						point(event, event.currentTarget)
					}}
					onPointerLeave={() => {
						setChart((chart) => ({ ...chart, at: null }))
					}}
					onBlur={() => {
						setChart((chart) => ({ ...chart, at: null }))
					}}
					onKeyDown={(event) => {
						const moves: Record<string, number> = {
							ArrowLeft: at() - 1,
							ArrowRight: at() + 1,
							Home: 0,
							End: count() - 1,
						}
						const next = moves[event.key]
						if (next === undefined) return
						event.preventDefault()
						setChart((chart) => ({
							...chart,
							at: Math.min(Math.max(next, 0), count() - 1),
						}))
					}}
				>
					{props.kind === `column` ? (
						<rect
							data-band=""
							x={plot().x(at()) - plot().band / 2}
							y={0}
							width={Math.max(plot().band, 0)}
							height={Math.max(plot().height - plot().bottom, 0)}
						/>
					) : (
						<line
							data-crosshair=""
							x1={plot().x(at())}
							x2={plot().x(at())}
							y1={0}
							y2={Math.max(plot().height - plot().bottom, 0)}
						/>
					)}
					{plot().ticks.map((tick) => (
						<line
							key={`grid-${tick}`}
							data-grid={tick === 0 ? `zero` : ``}
							x1={plot().left}
							x2={plot().width - plot().right}
							y1={plot().y(tick)}
							y2={plot().y(tick)}
						/>
					))}
					{plot().ticks.map((tick, index) => (
						<text
							key={`tick-${tick}`}
							data-tick=""
							x={plot().left - 8}
							y={plot().y(tick)}
						>
							{plot().texts[index] ?? ``}
						</text>
					))}
					{props.categories.map((category, index) => (
						<text
							key={`category-${index}`}
							data-category=""
							data-at={index === at() ? `` : undefined}
							x={plot().x(index)}
							y={plot().height - plot().bottom / 3}
						>
							{(count() - 1 - index) % plot().every === 0 ? category : ``}
						</text>
					))}
					{props.series.map((series, place) => (
						<g key={place} style={seriesColor(place)}>
							{props.kind === `column`
								? props.categories.map((_, index) => (
										<rect
											key={index}
											data-at={index === at() ? `` : undefined}
											x={columns(index)[place]?.x ?? 0}
											y={columns(index)[place]?.y ?? 0}
											width={columns(index)[place]?.width ?? 0}
											height={columns(index)[place]?.height ?? 0}
										/>
									))
								: null}
							{props.kind === `line` && props.area ? (
								<path data-area="" d={wash(series)} />
							) : null}
							{props.kind === `line` ? (
								<path data-line="" d={path(series)} />
							) : null}
							{props.kind === `line` && series.values[at()] !== undefined ? (
								<rect
									data-point=""
									x={plot().x(at()) - 4}
									y={plot().y(series.values[at()] ?? 0) - 4}
									width={8}
									height={8}
								/>
							) : null}
						</g>
					))}
					{plot().names.map((end) => (
						<text
							key={`name-${end.index}`}
							data-name=""
							x={plot().x(count() - 1) + 10}
							y={end.y}
						>
							{end.label}
						</text>
					))}
				</svg>
			)}
			{many() && plot().names.length === 0 ? (
				<chart-legend>
					{props.series.map((series, index) => (
						<span key={index} style={seriesColor(index)}>
							<i data-kind={props.area ? `column` : props.kind} />
							{series.label}
						</span>
					))}
				</chart-legend>
			) : null}
		</data-chart>
	)
}
