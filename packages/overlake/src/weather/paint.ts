import type { Hold } from "./hold.ts"
import { tone } from "./tone.ts"
import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../sky.ts"
import type { SkyPaletteName } from "../sky.ts"
import type { Sky } from "./scene.ts"
import { sceneFor } from "./scene.ts"
import { rainfall, randomSource, snowflakes } from "./glass.ts"
import { screen, sky } from "./sky.ts"
import {
	flurry,
	points,
	rainGlass,
	waterSurface,
	windowView,
} from "./weather.ts"

export type { Sky } from "./scene.ts"

export const DEFAULT_SCALE = 1.25
const CLOUD_SPEED = 0.25

/** How far out of focus the water on the pane is, in CSS pixels. */
const HAZE = 3

/** A four-stop ramp, the light held for ink, or the sky as it is. */
export type SkyTone = number[] | Hold | null

/**
 * What to show of a frame: all of it, or one of the two things it is made of.
 * The glass is the water on the pane, and clear everywhere else. Frost is not
 * drawn here: it keeps still under every sky, so it is a picture.
 */
export type SkyPart = "all" | "sky" | "glass"
const PARTS = ["all", "sky", "glass"] as const satisfies readonly SkyPart[]

/**
 * A picture to be kept, with nothing in it caught as it falls: no streaks of
 * rain and no flakes. `beads` is the water resting on the glass, as
 * `rainfall` gives it.
 */
export type Calm = { beads: Float32Array<ArrayBuffer> }

/** Create once per canvas. Draw with elapsed seconds, then stop to release GPU resources. */
export function paint(
	canvas: HTMLCanvasElement,
	options: {
		preserve?: boolean | undefined
		density?: number | undefined
		calm?: Calm | undefined
		/** The host asks for the sky and the glass itself, with `map`. */
		apart?: boolean | undefined
	} = {},
) {
	const { calm } = options
	const context = canvas.getContext("webgl2", {
		antialias: false,
		depth: false,
		// The glass is shown apart from the sky, and is clear between its drops.
		alpha: true,
		powerPreference: "low-power",
		preserveDrawingBuffer: options.preserve ?? false,
	})
	if (!context) return null
	const gl = context
	const programs: WebGLProgram[] = []
	function program(vertex: string, fragment: string) {
		const p = gl.createProgram()
		for (const [type, source] of [
			[gl.VERTEX_SHADER, vertex],
			[gl.FRAGMENT_SHADER, fragment],
		] as const) {
			const s = gl.createShader(type)!
			gl.shaderSource(s, source)
			gl.compileShader(s)
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
				throw Error(gl.getShaderInfoLog(s)!)
			gl.attachShader(p, s)
			gl.deleteShader(s)
		}
		gl.linkProgram(p)
		if (!gl.getProgramParameter(p, gl.LINK_STATUS))
			throw Error(gl.getProgramInfoLog(p)!)
		programs.push(p)
		gl.useProgram(p)
		for (const [i, name] of [
			"randomMap",
			"sky",
			"nextSky",
			"water",
			"drops",
		].entries())
			gl.uniform1i(gl.getUniformLocation(p, name), i)
		return {
			program: p,
			size: gl.getUniformLocation(p, "size"),
			time: gl.getUniformLocation(p, "time"),
			scene: gl.getUniformLocation(p, "scene"),
			scale: gl.getUniformLocation(p, "scale"),
			zoom: gl.getUniformLocation(p, "zoom"),
			blendTime: gl.getUniformLocation(p, "blendTime"),
			calm: gl.getUniformLocation(p, "calm"),
		}
	}
	const mapped = program(screen, tone)
	const stops = gl.getUniformLocation(mapped.program, "colors[0]")
	const [part, glazed, mode, haze, light, limit, floor, amount, shade] = [
		"part",
		"glazed",
		"mode",
		"haze",
		"light",
		"limit",
		"floorLight",
		"amount",
		"shade",
	].map((name) => gl.getUniformLocation(mapped.program, name))
	let original: WebGLTexture | null = null
	let saved = false,
		previousWidth = 0,
		previousHeight = 0
	const clouds = program(screen, sky)
	const view = program(screen, windowView)
	const surface = program(points, waterSurface)
	const drops = program(screen, rainGlass)
	const flakes = program(points, flurry)
	const buffer = gl.createBuffer()
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
	gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16)
	const textures = Array.from({ length: 5 }, (_, index) => {
		const tex = gl.createTexture()
		gl.activeTexture(gl.TEXTURE0 + index)
		gl.bindTexture(gl.TEXTURE_2D, tex)
		gl.texParameteri(
			gl.TEXTURE_2D,
			gl.TEXTURE_MIN_FILTER,
			index === 0 || index === 3 ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR,
		)
		for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
			gl.texParameteri(
				gl.TEXTURE_2D,
				axis,
				index ? gl.CLAMP_TO_EDGE : gl.REPEAT,
			)
		return tex
	})
	const random = randomSource(12345)
	gl.activeTexture(gl.TEXTURE0)
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.R8,
		256,
		256,
		0,
		gl.RED,
		gl.UNSIGNED_BYTE,
		Uint8Array.from({ length: 256 * 256 }, () => random() * 256),
	)
	const target = gl.createFramebuffer()
	const samples = [-1, -1]
	// A flake covers a part of the sky, which stays opaque behind it.
	gl.blendFuncSeparate(
		gl.SRC_ALPHA,
		gl.ONE_MINUS_SRC_ALPHA,
		gl.ONE,
		gl.ONE_MINUS_SRC_ALPHA,
	)
	let field: ReturnType<typeof rainfall> | undefined
	let current: SkyPaletteName | undefined
	let waterWidth = 0,
		waterHeight = 0
	let lastScale = 0
	let wet = false,
		density = 1
	let fieldAspect = 0
	let fieldCondition: string | undefined
	// Keep the unmodified sky, to finish it in other ways.
	function save() {
		gl.activeTexture(gl.TEXTURE1)
		if (!original) {
			original = gl.createTexture()
			gl.bindTexture(gl.TEXTURE_2D, original)
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
		}
		gl.bindTexture(gl.TEXTURE_2D, original)
		if (previousWidth !== canvas.width || previousHeight !== canvas.height) {
			previousWidth = canvas.width
			previousHeight = canvas.height
			gl.copyTexImage2D(
				gl.TEXTURE_2D,
				0,
				gl.RGB,
				0,
				0,
				canvas.width,
				canvas.height,
				0,
			)
		} else
			gl.copyTexSubImage2D(
				gl.TEXTURE_2D,
				0,
				0,
				0,
				0,
				0,
				canvas.width,
				canvas.height,
			)
		saved = true
	}
	function finish(tone: SkyTone, which: SkyPart = "all") {
		gl.activeTexture(gl.TEXTURE1)
		gl.bindTexture(gl.TEXTURE_2D, original)
		gl.useProgram(mapped.program)
		gl.uniform1i(part!, PARTS.indexOf(which))
		gl.uniform1i(glazed!, Number(wet))
		gl.uniform1f(haze!, wet ? HAZE * density : 0)
		gl.uniform1i(mode!, tone === null ? 0 : Array.isArray(tone) ? 1 : 2)
		if (Array.isArray(tone)) gl.uniform3fv(stops, tone)
		else if (tone) {
			gl.uniform1i(light!, Number(tone.light))
			gl.uniform1f(limit!, tone.limit)
			gl.uniform1f(floor!, tone.floor)
			gl.uniform1f(amount!, tone.amount)
			gl.uniform3fv(shade!, tone.shade)
		}
		gl.drawArrays(gl.TRIANGLES, 0, 3)
	}
	return {
		draw(value: Sky, elapsed: number, scale = DEFAULT_SCALE, idle = false) {
			// Slow the entire weather clock without reducing display cadence.
			const time = elapsed * 0.5
			// Cloud drifts at a quarter of that. Rain and snow still fall.
			const drift = time * CLOUD_SPEED
			if (!Number.isFinite(scale) || scale <= 0)
				throw new RangeError("Sky scale must be positive")
			const { condition, daypart } = sceneFor(value)
			const scene = skyPalette(condition, daypart)
			const width = canvas.clientWidth,
				height = canvas.clientHeight
			if (!width || !height) return
			saved = false
			// Short windows crop a larger sheet of weather. A droplet remains
			// legible in an app bar, and a flake stays round in portrait.
			const paneHeight = Math.max(height, width / 2)
			const zoom = Math.max(
				1,
				scale *
					Math.max(260 / paneHeight, Math.sqrt(Math.max(1, 480 / paneHeight))),
			)
			wet = condition === "rain"
			// The glass relief and lens normals need the same texel grid even
			// at rest. Only soften the other skies on high-density displays.
			const soften = idle && !wet
			const ratio = Math.min(
				options.density ?? devicePixelRatio,
				soften ? 1.5 : 2,
				4096 / Math.max(width, height),
				Math.sqrt((soften ? 2_500_000 : 5_000_000) / (width * height)),
			)
			density = ratio
			const w = Math.max(1, Math.round(width * ratio))
			const h = Math.max(1, Math.round(height * ratio))
			// Reuse adjacent density samples across display frames. Bound the cost
			// of evaluating both decks independently of display pixel density.
			const paneH = Math.max(h, w / 2)
			const resolution = Math.min(1, Math.sqrt(550_000 / (w * paneH)))
			const skyW = Math.max(1, Math.round(w * resolution))
			const skyH = Math.max(1, Math.round(paneH * resolution))
			const hz = 8
			const sample =
				condition === "clear" && daypart === "night" ? 0 : drift * hz
			const tick = Math.floor(sample)
			const use = (pass: ReturnType<typeof program>, seconds = time) => {
				gl.useProgram(pass.program)
				gl.uniform2f(pass.size, w, h)
				gl.uniform1f(pass.time, seconds)
				gl.uniform1f(pass.blendTime, sample - tick)
				gl.uniform2i(
					pass.scene,
					SKY_CONDITIONS.indexOf(condition),
					DAYPARTS.indexOf(daypart),
				)
				gl.uniform1f(pass.scale, scale)
				gl.uniform1f(pass.zoom, calm ? 1 : zoom)
				gl.uniform1i(pass.calm, Number(calm !== undefined))
			}
			const resized = canvas.width !== w || canvas.height !== h
			if (!current || resized) {
				canvas.width = w
				canvas.height = h
				for (const texture of textures.slice(1, 3)) {
					gl.activeTexture(gl.TEXTURE1)
					gl.bindTexture(gl.TEXTURE_2D, texture)
					gl.texImage2D(
						gl.TEXTURE_2D,
						0,
						gl.RGBA,
						skyW,
						skyH,
						0,
						gl.RGBA,
						gl.UNSIGNED_BYTE,
						null,
					)
				}
			}
			if (resized || current !== scene || lastScale !== scale) {
				lastScale = scale
				current = scene
				samples.fill(-1)
			}
			// A change of light or a shorter crop leaves water on the same pane.
			const aspect = width / paneHeight / zoom
			if (fieldCondition !== condition || fieldAspect !== aspect) {
				fieldCondition = condition
				fieldAspect = aspect
				field = wet
					? calm
						? () => calm.beads
						: rainfall(aspect)
					: condition === "snow" && !calm
						? snowflakes(aspect)
						: undefined
			}
			function deck(index: number) {
				const slot = index & 1
				const texture = textures[slot + 1]!
				if (samples[slot] !== index) {
					gl.bindFramebuffer(gl.FRAMEBUFFER, target)
					gl.framebufferTexture2D(
						gl.FRAMEBUFFER,
						gl.COLOR_ATTACHMENT0,
						gl.TEXTURE_2D,
						texture,
						0,
					)
					gl.viewport(0, 0, skyW, skyH)
					use(clouds, index / hz)
					gl.drawArrays(gl.TRIANGLES, 0, 3)
					gl.bindFramebuffer(gl.FRAMEBUFFER, null)
					gl.activeTexture(gl.TEXTURE1)
					gl.bindTexture(gl.TEXTURE_2D, texture)
					gl.generateMipmap(gl.TEXTURE_2D)
					samples[slot] = index
				}
				return texture
			}
			const first = deck(tick)
			const second = sample === tick ? first : deck(tick + 1)
			gl.activeTexture(gl.TEXTURE1)
			gl.bindTexture(gl.TEXTURE_2D, first)
			gl.activeTexture(gl.TEXTURE2)
			gl.bindTexture(gl.TEXTURE_2D, second)
			gl.viewport(0, 0, w, h)
			use(view)
			gl.drawArrays(gl.TRIANGLES, 0, 3)
			// Flakes fall beyond the glass, so they are a part of the sky.
			if (field && !wet) scatter(flakes, field(time), 4)
			if (!wet) return
			// The sky alone, for the last pass to put the glass over.
			save()
			if (waterWidth !== w || waterHeight !== h) {
				for (const index of [3, 4]) {
					gl.activeTexture(gl.TEXTURE0 + index)
					gl.texImage2D(
						gl.TEXTURE_2D,
						0,
						gl.RGBA,
						w,
						h,
						0,
						gl.RGBA,
						gl.UNSIGNED_BYTE,
						null,
					)
				}
				waterWidth = w
				waterHeight = h
			}
			const onto = (texture: WebGLTexture) => {
				gl.bindFramebuffer(gl.FRAMEBUFFER, target)
				gl.framebufferTexture2D(
					gl.FRAMEBUFFER,
					gl.COLOR_ATTACHMENT0,
					gl.TEXTURE_2D,
					texture,
					0,
				)
				gl.clear(gl.COLOR_BUFFER_BIT)
			}
			if (field) {
				onto(textures[3]!)
				gl.blendEquation(gl.MAX)
				scatter(surface, field(time), 8)
				gl.blendEquation(gl.FUNC_ADD)
				onto(textures[4]!)
				use(drops)
				gl.drawArrays(gl.TRIANGLES, 0, 3)
				gl.bindFramebuffer(gl.FRAMEBUFFER, null)
				gl.activeTexture(gl.TEXTURE4)
				gl.generateMipmap(gl.TEXTURE_2D)
			}
			if (!options.apart) finish(null)

			function scatter(
				pass: ReturnType<typeof program>,
				data: Float32Array<ArrayBuffer>,
				stride: 4 | 8,
			) {
				use(pass)
				gl.vertexAttribPointer(0, 4, gl.FLOAT, false, stride * 4, 0)
				gl.enableVertexAttribArray(0)
				if (stride === 8) gl.enableVertexAttribArray(1)
				gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW)
				gl.enable(gl.BLEND)
				gl.drawArrays(gl.POINTS, 0, data.length / stride)
				gl.disableVertexAttribArray(0)
				gl.disableVertexAttribArray(1)
				gl.disable(gl.BLEND)
			}
		},
		// Draws the same frame again for a surface that needs other colors. The sky
		// is stored only then, and serves every depth and any window that scrolls.
		map(tone: SkyTone, which: SkyPart = "all") {
			if (!current || (!saved && !tone)) return
			if (!saved) save()
			finish(tone, which)
		},
		/** Whether there is water on the glass. */
		get glazed() {
			return wet
		},
		stop() {
			gl.deleteTexture(original)
			gl.deleteBuffer(buffer)
			gl.deleteFramebuffer(target)
			for (const tex of textures) gl.deleteTexture(tex)
			for (const p of programs) gl.deleteProgram(p)
		},
	}
}
