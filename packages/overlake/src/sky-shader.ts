import type { Daypart, SkyCondition } from "./sky.ts"
import { DAYPARTS, SKY_CONDITIONS } from "./sky.ts"

/**
 * The weather, drawn: one fragment shader with a field for each condition,
 * painted in the palette's own colors.
 *
 * The shader never chooses a color. It works out how much of the sky is at
 * each point, from 0 to 1, and that is laid on the ramp from the page
 * (`--bg-color`) through the three washes (`--bg-wash-1` to `3`). The
 * strongest wash stands 1.5 to 1 from the page and every text color is
 * checked against it, so nothing the sky draws can take text under its
 * contrast.
 *
 * It is cheap on purpose: a single triangle, four octaves of noise at most,
 * drawn at half the element's size in CSS pixels (the sky is soft, so a
 * finer grid buys nothing), at most thirty times a second, and not at all
 * while the page is hidden or the canvas is out of view.
 */

const VERTEX = `
attribute vec2 a_position;
void main() {
	gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const FRAGMENT = `
precision mediump float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_from;  // condition, daypart
uniform vec2 u_to;
uniform float u_mix;
uniform vec3 u_page;
uniform vec3 u_wash1;
uniform vec3 u_wash2;
uniform vec3 u_wash3;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
		u.y
	);
}

float fbm(vec2 p) {
	float value = 0.0;
	float amplitude = 0.5;
	for (int octave = 0; octave < 4; octave++) {
		value += amplitude * noise(p);
		p = p * 2.03 + vec2(17.0, 9.0);
		amplitude *= 0.5;
	}
	return value;
}

// Where the light comes from at each part of the day, in screen heights.
vec2 sunAt(float part, float aspect) {
	if (part < 0.5) return vec2(0.12 * aspect, 0.18);
	if (part < 1.5) return vec2(0.78 * aspect, 1.05);
	if (part < 2.5) return vec2(0.9 * aspect, 0.12);
	return vec2(0.3 * aspect, 1.2);
}

float glow(vec2 p, float part, float aspect, float t) {
	vec2 sun = sunAt(part, aspect);
	float d = length(p - sun);
	float light = 0.62 * exp(-d * d * 1.6) + 0.12 * exp(-d * 5.0);
	// Air moving in the light: barely there.
	light += 0.06 * (noise(p * 2.5 + vec2(t * 0.03, t * 0.01)) - 0.5);
	return light;
}

float stars(vec2 p, float t, float amount) {
	float sum = 0.0;
	for (int layer = 0; layer < 2; layer++) {
		float size = layer == 0 ? 26.0 : 13.0;
		vec2 q = p * size;
		vec2 cell = floor(q);
		float h = hash(cell + float(layer) * 31.0);
		if (h > 0.22) continue;
		vec2 at = vec2(hash(cell + 7.0), hash(cell + 13.0)) * 0.7 + 0.15;
		float d = length(fract(q) - at);
		float radius = layer == 0 ? 0.13 : 0.09;
		float twinkle = 0.65 + 0.35 * sin(t * (0.6 + h * 3.0) + h * 40.0);
		sum += smoothstep(radius, 0.0, d) * twinkle * (layer == 0 ? 0.8 : 1.0);
	}
	// Higher up is darker, so more of them show.
	return sum * amount * smoothstep(0.1, 0.7, p.y);
}

float clouds(vec2 p, float t, float cover) {
	float n = fbm(p * vec2(1.1, 2.2) + vec2(t * 0.012, 0.0));
	float body = smoothstep(1.0 - cover - 0.12, 1.0 - cover + 0.28, n);
	float shade = 0.65 + 0.35 * fbm(p * 3.0 + vec2(t * 0.02, 3.0));
	return body * shade;
}

float overcast(vec2 p, float t) {
	float low = fbm(p * vec2(0.8, 1.6) + vec2(t * 0.008, 0.0));
	float high = fbm(p * vec2(2.0, 3.5) - vec2(t * 0.015, 0.0));
	return 0.2 + 0.45 * low + 0.25 * high;
}

float rain(vec2 p, float t) {
	// Slanted a little, as rain is in any wind.
	vec2 q = vec2(p.x + p.y * 0.12, p.y);
	float sum = 0.0;
	for (int layer = 0; layer < 3; layer++) {
		float depth = float(layer);
		float columns = 34.0 + depth * 26.0;
		float column = floor(q.x * columns);
		float h = hash(vec2(column, depth));
		if (h > 0.5) continue;
		float across = abs(fract(q.x * columns) - 0.5);
		float speed = (1.6 - depth * 0.35) * (0.8 + h * 0.4);
		float phase = fract(q.y * 0.9 + t * speed + h * 7.0);
		float tail = 0.16 - depth * 0.03;
		float streak = phase < tail ? phase / tail : 0.0;
		sum += streak * smoothstep(0.18, 0.0, across) * (0.9 - depth * 0.25);
	}
	return sum;
}

float snow(vec2 p, float t) {
	float sum = 0.0;
	for (int layer = 0; layer < 3; layer++) {
		float depth = float(layer);
		float size = 5.0 + depth * 4.0;
		vec2 q = p * size;
		q.y += t * (0.55 - depth * 0.12);
		q.x += sin(t * 0.5 + q.y * 0.6 + depth * 2.0) * 0.35;
		vec2 cell = floor(q);
		float h = hash(cell + depth * 17.0);
		if (h > 0.55) continue;
		vec2 at = vec2(hash(cell + 3.0), hash(cell + 5.0)) * 0.6 + 0.2;
		float d = length(fract(q) - at);
		float radius = 0.11 - depth * 0.025;
		sum += smoothstep(radius, radius * 0.25, d) * (1.0 - depth * 0.25);
	}
	return sum;
}

float smog(vec2 p, float t) {
	float bands = fbm(vec2(p.x * 0.5 + t * 0.01, p.y * 2.6));
	float drift = fbm(vec2(p.x * 1.3 - t * 0.006, p.y * 4.0 + 5.0));
	float heavy = 1.0 - smoothstep(0.0, 1.1, p.y);
	return 0.15 + 0.35 * heavy + 0.35 * bands * (0.5 + heavy) + 0.12 * drift;
}

float weather(vec2 scene, vec2 p, float aspect, float t) {
	float condition = scene.x;
	float part = scene.y;
	float starry = part > 2.5 ? 1.0 : part > 1.5 ? 0.3 : 0.0;
	if (condition < 0.5) {
		return glow(p, part, aspect, t) * (1.0 - starry * 0.7) + stars(p, t, starry);
	}
	if (condition < 1.5) {
		float clear = glow(p, part, aspect, t) * 0.75 + stars(p, t, starry * 0.6);
		float cloud = clouds(p, t, 0.38);
		return mix(clear * 0.7, 0.55 + 0.4 * cloud, smoothstep(0.0, 0.6, cloud));
	}
	if (condition < 2.5) return overcast(p, t);
	if (condition < 3.5) return overcast(p, t) * 0.55 + rain(p, t) * 0.75;
	if (condition < 4.5) return overcast(p, t) * 0.45 + 0.1 + snow(p, t) * 0.8;
	return smog(p, t);
}

// On a light page the washes are darker than the page, so the sky sits at
// the washes and whatever is light, the sun, a flake, a streak of rain,
// rises toward the page. On a dark page it is the other way up.
float field(vec2 scene, vec2 p, float aspect, float t) {
	float v = weather(scene, p, aspect, t);
	return scene.y < 1.5 ? 0.62 * (1.0 - clamp(v, 0.0, 1.0)) : v;
}

vec3 ramp(float v) {
	v = clamp(v, 0.0, 1.0) * 3.0;
	if (v < 1.0) return mix(u_page, u_wash1, v);
	if (v < 2.0) return mix(u_wash1, u_wash2, v - 1.0);
	return mix(u_wash2, u_wash3, v - 2.0);
}

void main() {
	float aspect = u_resolution.x / u_resolution.y;
	vec2 p = gl_FragCoord.xy / u_resolution.y;
	float v = field(u_to, p, aspect, u_time);
	if (u_mix < 1.0) v = mix(field(u_from, p, aspect, u_time), v, u_mix);
	vec3 color = ramp(v);
	// The page and the washes are close together, so dither away the bands
	// eight bits would leave between them.
	color += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) / 255.0;
	gl_FragColor = vec4(color, 1.0);
}
`

export type SkyScene = { condition: SkyCondition; daypart: Daypart }

export type SkyPainterOptions = {
	/** What to draw. Asked every frame, so it can follow the page. */
	scene: () => SkyScene
	/** Canvas pixels per CSS pixel. */
	scale?: number | undefined
	/** The most frames a second it draws. */
	fps?: number | undefined
}

export type SkyPainter = { stop: () => void }

/** How long one sky takes to become the next, as the palette's own fade. */
const FADE_MS = 1600

type Rgb = [number, number, number]

const COLOR_TOKENS = [
	`--bg-color`,
	`--bg-wash-1`,
	`--bg-wash-2`,
	`--bg-wash-3`,
] as const

let probe: CanvasRenderingContext2D | null = null

/** Any CSS color, as the browser resolves it, in 0 to 1 sRGB. */
function toRgb(color: string): Rgb {
	const direct = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(color)
	if (direct) {
		return [
			Number(direct[1]) / 255,
			Number(direct[2]) / 255,
			Number(direct[3]) / 255,
		]
	}
	probe ??= document.createElement(`canvas`).getContext(`2d`)
	if (!probe) return [0, 0, 0]
	probe.fillStyle = `#000`
	probe.fillStyle = color
	probe.fillRect(0, 0, 1, 1)
	const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data
	return [r / 255, g / 255, b / 255]
}

function compile(
	gl: WebGLRenderingContext,
	type: number,
	source: string,
): WebGLShader {
	const shader = gl.createShader(type)
	if (!shader) throw new Error(`no shader`)
	gl.shaderSource(shader, source)
	gl.compileShader(shader)
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		throw new Error(gl.getShaderInfoLog(shader) ?? `shader did not compile`)
	}
	return shader
}

function sceneVector(scene: SkyScene): [number, number] {
	return [
		SKY_CONDITIONS.indexOf(scene.condition),
		DAYPARTS.indexOf(scene.daypart),
	]
}

const sameScene = (a: SkyScene, b: SkyScene) =>
	a.condition === b.condition && a.daypart === b.daypart

/**
 * Draws the sky into `canvas` until stopped. Without WebGL it draws
 * nothing, and the page shows through.
 */
export function paintSky(
	canvas: HTMLCanvasElement,
	options: SkyPainterOptions,
): SkyPainter {
	const gl = canvas.getContext(`webgl`, {
		alpha: true,
		premultipliedAlpha: true,
		antialias: false,
		depth: false,
		powerPreference: `low-power`,
		preserveDrawingBuffer: false,
	})
	if (!gl) return { stop: () => {} }

	const program = gl.createProgram()
	gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
	gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
	gl.linkProgram(program)
	gl.useProgram(program)

	// One triangle that covers the screen.
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW,
	)
	const position = gl.getAttribLocation(program, `a_position`)
	gl.enableVertexAttribArray(position)
	gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

	const at = (name: string) => gl.getUniformLocation(program, name)
	const uniforms = {
		resolution: at(`u_resolution`),
		time: at(`u_time`),
		from: at(`u_from`),
		to: at(`u_to`),
		mix: at(`u_mix`),
		colors: [at(`u_page`), at(`u_wash1`), at(`u_wash2`), at(`u_wash3`)],
	}

	const scale = options.scale ?? 0.5
	const interval = 1000 / (options.fps ?? 30)
	const still = matchMedia(`(prefers-reduced-motion: reduce)`)

	let from = options.scene()
	let to = from
	let fadeStart = -Infinity
	let colorKey = ``
	let visible = true
	let dirty = true
	let last = -Infinity
	let frame = 0
	const started = performance.now()

	const resize = () => {
		const width = Math.max(1, Math.round(canvas.clientWidth * scale))
		const height = Math.max(1, Math.round(canvas.clientHeight * scale))
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width
			canvas.height = height
			gl.viewport(0, 0, width, height)
			dirty = true
		}
	}
	const sizes = new ResizeObserver(resize)
	sizes.observe(canvas)
	const sight = new IntersectionObserver(([entry]) => {
		visible = entry?.isIntersecting ?? true
	})
	sight.observe(canvas)

	const draw = (now: number) => {
		frame = requestAnimationFrame(draw)
		if (!visible || document.hidden || now - last < interval) return
		const scene = options.scene()
		if (!sameScene(scene, to)) {
			from = to
			to = scene
			fadeStart = now
			dirty = true
		}
		const style = getComputedStyle(canvas)
		const colors = COLOR_TOKENS.map((token) => style.getPropertyValue(token))
		const key = colors.join(`|`)
		if (key !== colorKey) {
			colorKey = key
			colors.forEach((color, index) => {
				gl.uniform3fv(uniforms.colors[index] ?? null, toRgb(color))
			})
			dirty = true
		}
		const fade = Math.min(1, (now - fadeStart) / FADE_MS)
		// Holding still, the sky is drawn only when something changed.
		if (still.matches && !dirty && fade >= 1) return
		last = now
		dirty = false
		resize()
		const time = still.matches ? 40 : (now - started) / 1000
		gl.uniform2f(uniforms.resolution, canvas.width, canvas.height)
		gl.uniform1f(uniforms.time, time)
		gl.uniform2fv(uniforms.from, sceneVector(from))
		gl.uniform2fv(uniforms.to, sceneVector(to))
		gl.uniform1f(uniforms.mix, still.matches ? 1 : fade)
		gl.drawArrays(gl.TRIANGLES, 0, 3)
	}
	frame = requestAnimationFrame(draw)

	return {
		stop: () => {
			cancelAnimationFrame(frame)
			sizes.disconnect()
			sight.disconnect()
			gl.getExtension(`WEBGL_lose_context`)?.loseContext()
		},
	}
}
