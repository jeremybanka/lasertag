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

// Stars: pinpricks measured in canvas pixels, a pixel or two across with
// a faint halo, so they stay small at any size; the brightest few catch a
// short cross.
float stars(vec2 p, float t, float amount) {
	if (amount <= 0.0) return 0.0;
	float sum = 0.0;
	for (int layer = 0; layer < 3; layer++) {
		float depth = float(layer);
		float size = 9.0 + depth * 8.0;
		vec2 q = p * size;
		vec2 cell = floor(q);
		float h = hash(cell + depth * 31.0);
		if (h > 0.3) continue;
		vec2 at = vec2(hash(cell + 7.0), hash(cell + 13.0)) * 0.7 + 0.15;
		vec2 d = (fract(q) - at) / size * u_resolution.y;
		float r = length(d);
		float big = 1.0 - depth * 0.25;
		float twinkle = 0.7 + 0.3 * sin(t * (0.5 + h * 3.0) + h * 40.0);
		float point = smoothstep(0.9 * big, 0.3 * big, r)
			+ 0.25 * exp(-r * r * 0.6 / big);
		float cross = layer == 0 && h < 0.05
			? 0.25 * exp(-abs(d.x) * 2.5 - d.y * d.y * 0.5)
				+ 0.25 * exp(-abs(d.y) * 2.5 - d.x * d.x * 0.5)
			: 0.0;
		sum += (point + cross) * twinkle * (1.0 - depth * 0.2);
	}
	// Higher up is darker, so more of them show.
	return sum * amount * smoothstep(0.05, 0.6, p.y);
}

// How much cloud is at a point. The noise is warped by noise, which curls
// its edges into billows instead of leaving them as smooth blobs.
float density(vec2 p, float t) {
	vec2 q = p * vec2(2.4, 3.0) + vec2(t * 0.03, 0.0);
	vec2 warp = vec2(
		fbm(q * 0.6 + vec2(0.0, t * 0.01)),
		fbm(q * 0.6 + vec2(5.2, 1.3))
	);
	// Warped noise gathers around 0.46 with a spread of about 0.12; this
	// spreads it nearly evenly over 0 to 1, so \`cover\` is the share of sky
	// the cloud covers.
	return clamp((fbm(q + warp * 0.9) - 0.457) * 2.6 + 0.5, 0.0, 1.0);
}

// Cumulus, as vapor rather than paper: thin cloud is see-through and only
// the thick of it is solid; fine noise eats into the thin parts so the edges
// fray into wisps; and it is lit on the side that faces the sun, shaded
// where it is deep. Returns how much cloud there is and how bright it is.
vec2 clouds(vec2 p, float t, float cover, vec2 sun) {
	float thick = density(p, t) - (1.0 - cover);
	if (thick < -0.2) return vec2(0.0);
	float detail = fbm(p * vec2(9.0, 12.0) + vec2(t * 0.05, 0.0));
	float thin = 1.0 - smoothstep(0.0, 0.35, thick);
	float eroded = thick - (detail - 0.45) * 0.4 * thin;
	float body = smoothstep(-0.03, 0.32, eroded);
	if (body <= 0.001) return vec2(0.0);
	// Where the cloud thins toward the sun, its surface faces the light.
	vec2 toward = normalize(sun - p) * 0.018;
	float lit = clamp(
		(thick - density(p + toward, t) + (1.0 - cover)) * 6.0 + 0.5,
		0.0,
		1.0
	);
	float core = smoothstep(0.1, 0.5, thick);
	float bright = 0.45 + 0.5 * lit - 0.25 * core * (1.0 - lit)
		+ 0.12 * (detail - 0.5);
	return vec2(body, bright);
}

// Cirrus: high, thin streaks drawn out by the wind.
float cirrus(vec2 p, float t) {
	vec2 q = vec2(p.x * 1.3 + t * 0.02, p.y * 7.0 + sin(p.x * 1.7 + t * 0.01) * 0.9);
	float n = fbm(q + vec2(fbm(q * 0.5) * 1.6, 0.0));
	return smoothstep(0.52, 0.8, n) * smoothstep(0.25, 0.85, p.y);
}

float overcast(vec2 p, float t) {
	float low = fbm(p * vec2(0.8, 1.6) + vec2(t * 0.008, 0.0));
	float high = fbm(p * vec2(2.0, 3.5) - vec2(t * 0.015, 0.0));
	return 0.2 + 0.45 * low + 0.25 * high;
}

// Rain falling gently behind the glass, in three depths: the near rain
// longer, brighter and quicker, the far rain fine and slow, all leaning a
// little with the wind.
float streaks(vec2 p, float t) {
	float sum = 0.0;
	for (int layer = 0; layer < 3; layer++) {
		float depth = float(layer);
		vec2 q = vec2(p.x + p.y * (0.16 - depth * 0.03), p.y);
		float columns = 22.0 + depth * 22.0;
		float column = floor(q.x * columns);
		float h = hash(vec2(column, depth + 3.0));
		float across = abs(fract(q.x * columns) - 0.5 - (h - 0.5) * 0.5);
		float speed = (0.9 - depth * 0.22) * (0.85 + h * 0.3);
		// Two drops a column, out of step, so the rain never empties.
		float lanes = 0.0;
		for (int lane = 0; lane < 2; lane++) {
			float offset = h * 7.0 + float(lane) * 0.53;
			float phase = fract(q.y * (0.7 + depth * 0.3) + t * speed + offset);
			float tail = 0.2 - depth * 0.05;
			lanes += phase < tail ? smoothstep(0.0, tail, phase) : 0.0;
		}
		float width = 0.1 - depth * 0.025;
		sum += lanes * smoothstep(width, 0.0, across) * (0.95 - depth * 0.3);
	}
	return sum;
}

// A bead of water on the glass, as a small lens: a highlight up and to the
// left, a crescent of shadow down and to the right. \`local\` and \`r\` are in
// the same units; the result is about -0.3 to 0.9.
float bead(vec2 local, float r) {
	float d = length(local);
	if (r <= 0.0 || d > r) return 0.0;
	float body = smoothstep(r, r * 0.75, d);
	float light = dot(local / r, vec2(-0.53, 0.85));
	float shine = smoothstep(r * 0.4, 0.0, length(local - r * vec2(-0.28, 0.38)));
	return body * (0.18 + 0.3 * light) + 0.6 * shine;
}

// Beads that gather on the glass and dry away, in two sizes.
float beads(vec2 p, float t) {
	float sum = 0.0;
	for (int layer = 0; layer < 2; layer++) {
		float size = layer == 0 ? 16.0 : 34.0;
		vec2 q = p * size;
		vec2 cell = floor(q);
		float h = hash(cell + float(layer) * 11.0);
		if (h > 0.6) continue;
		vec2 at = vec2(hash(cell + 1.3), hash(cell + 7.1)) * 0.5 + 0.25;
		float life = fract(t * 0.04 + h * 9.0);
		float grown = smoothstep(0.0, 0.15, life) * smoothstep(1.0, 0.75, life);
		float r = (0.14 + 0.16 * hash(cell + 3.3)) * grown;
		sum += bead(fract(q) - at, r) * (layer == 0 ? 1.0 : 0.6);
	}
	return sum;
}

// Drops that grow too heavy and run down the glass in starts and stops,
// wiping a path and leaving a trail of smaller beads behind them. Returns
// the water drawn, and how much of the glass the drops have wiped.
vec2 runs(vec2 p, float t) {
	float columns = 9.0;
	float col = floor(p.x * columns);
	float h = hash(vec2(col, 4.2));
	if (h > 0.65) return vec2(0.0);
	// Stop, then slide: the drop waits for enough water to move it.
	float rate = 0.6 + h;
	float k = t * rate + h * 5.0;
	float travelled = (floor(k) + smoothstep(0.35, 1.0, fract(k))) * (0.07 + 0.06 * h) / rate * 1.4;
	float y = 1.25 - fract(travelled / 1.7 + h) * 1.7;
	// Its path wanders, and the trail follows the same path.
	float path = (col + 0.5 + 0.22 * sin(p.y * 6.0 + h * 20.0)) / columns;
	vec2 local = vec2(p.x - path, p.y - y) * columns;
	// Fatter at the bottom, drawn out above.
	vec2 shaped = vec2(local.x, local.y > 0.0 ? local.y * 0.62 : local.y);
	float drop = bead(shaped, 0.27 + 0.07 * h);
	float above = p.y - y;
	float wiped = smoothstep(0.2, 0.1, abs(local.x))
		* step(0.0, above) * smoothstep(0.6, 0.15, above);
	// What it leaves behind: a line of small beads, drying as it goes.
	vec2 tq = vec2(local.x, above * columns * 2.6);
	float tcell = floor(tq.y);
	float th = hash(vec2(tcell, col));
	float fade = smoothstep(0.5, 0.05, above) * step(0.05, above);
	float trail = th < 0.6
		? bead(vec2(tq.x + (th - 0.3) * 0.1, fract(tq.y) - 0.5), 0.09 * fade)
		: 0.0;
	return vec2(drop + trail, wiped);
}

float rain(vec2 p, float t) {
	vec2 running = runs(p, t);
	return streaks(p, t) * 0.55
		+ beads(p, t) * (1.0 - running.y)
		+ running.x
		- running.y * 0.05;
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

float weather(vec2 scene, vec2 p, float aspect, float t) {
	float condition = scene.x;
	float part = scene.y;
	float starry = part > 2.5 ? 1.0 : part > 1.5 ? 0.3 : 0.0;
	if (condition < 0.5) {
		return glow(p, part, aspect, t) * (1.0 - starry * 0.7) + stars(p, t, starry);
	}
	vec2 sun = sunAt(part, aspect);
	if (condition < 1.5) {
		float clear = glow(p, part, aspect, t) * 0.6 + stars(p, t, starry)
			+ cirrus(p, t) * 0.3;
		vec2 cloud = clouds(p, t, 0.42, sun);
		return mix(clear, cloud.y, cloud.x);
	}
	if (condition < 2.5) {
		// By night the stars show where the cloud parts.
		float gaps = overcast(p, t) * (0.5 - starry * 0.2) + stars(p, t, starry * 0.8);
		vec2 cloud = clouds(p, t, 0.8, sun);
		return mix(gaps, 0.15 + 0.75 * cloud.y, cloud.x);
	}
	if (condition < 3.5) return overcast(p, t) * 0.45 + rain(p, t) * 0.7;
	return overcast(p, t) * 0.45 + 0.1 + snow(p, t) * 0.8;
}

// On a light page the washes are darker than the page, so the sky sits at
// the washes and whatever is light, the sun, a flake, a drop's highlight,
// rises toward the page. On a dark page it is the other way up.
float field(vec2 scene, vec2 p, float aspect, float t) {
	float v = weather(scene, p, aspect, t);
	return scene.y < 1.5 ? 0.8 * (1.0 - clamp(v, 0.0, 1.0)) : v;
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
	// By night the sky is grey, whatever the tiles' hue, at the same
	// luminance, so its contrast is unchanged; and the city's lamps light
	// it from below with a faint warm pink, the glow of hydrogen. The tint
	// adds red and takes away as much luminance in green, so text over it
	// keeps its contrast too.
	float night = mix(step(2.5, u_from.y), step(2.5, u_to.y), u_mix);
	if (night > 0.0) {
		vec3 linear = pow(color, vec3(2.2));
		float luminance = dot(linear, vec3(0.2126, 0.7152, 0.0722));
		color = mix(color, vec3(pow(luminance, 1.0 / 2.2)), night);
		float below = 1.0 - smoothstep(0.0, 0.75, p.y);
		below *= below * (0.85 + 0.3 * noise(vec2(p.x * 1.5 + u_time * 0.01, 3.0)));
		color += night * below * vec3(0.05, -0.0145, 0.004);
	}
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
	/**
	 * The token the sky starts from, where there is no weather: the page
	 * color, `--bg-color`, unless named. The washes are always the far end.
	 */
	ground?: string | undefined
	/**
	 * Keep each frame after it is shown, so it can be copied from at any
	 * time, not only as it is drawn.
	 */
	preserve?: boolean | undefined
	/** Called after each frame is drawn. */
	onDraw?: (() => void) | undefined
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
		preserveDrawingBuffer: options.preserve ?? false,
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
		const colors = COLOR_TOKENS.map((token, index) =>
			style.getPropertyValue(index === 0 ? (options.ground ?? token) : token),
		)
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
		options.onDraw?.()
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
