import { grainImage } from "../../../src/grain.ts"

/**
 * Round six draws paper, glass, grain and seals in one pass, so what is
 * behind a word can be read back exactly as it is shown.
 *
 * - Grain is a step in lightness (Oklab), up as often as down. A strength of
 *   2 is a standard deviation of 2 percent of the way from black to white,
 *   on any color. The page keeps its own color on average.
 * - Holding the light keeps the sky's hue and moves only its luminance, with
 *   a soft knee, until the ink on it reads at the ratio asked for.
 * - A seal is one step in lightness, whatever is behind it.
 *
 * `now` draws the library's own blends and ramps instead, to compare with.
 */
export type Rgb = [number, number, number]
/** Left, top, width and height, in CSS pixels. */
export type Box = [number, number, number, number]

export type Look = {
	now: boolean
	paperGrain: number
	glassGrain: number
	/** How colored the grain is: 1 as the noise comes, 0 for grey. */
	speckle: number
	/** Contrast to hold the sky to against `ink`. 0 leaves it alone. */
	hold: number
	/** Hold the whole window, or only behind the words. */
	whole: boolean
	/** Turn the light down evenly, for light ink on a day sky. */
	exposed: boolean
	/** Blur behind the words, in CSS pixels. */
	calm: number
	/** The sky's own color, 1, or the palette's ramp, 0. */
	color: number
	seal: number
	smallSeal: number
}

export type Tokens = {
	page: Rgb
	ink: Rgb
	/** What a cloud turns as it is darkened: the palette's tile. */
	shade: Rgb
	ramp: Rgb[]
	paperBlend: string
	paperOpacity: number
	glassBlend: string
	glassOpacity: number
}

export type Cell = {
	box: Box
	panes: Box[]
	/** What the weather covers: the cell, or less of it. */
	sky: Box
	words: Box[]
	look: Look
	tokens: Tokens
	/** Whether today's glass is the ramp or the sky in full color. */
	ramped: boolean
}

const PANES = 12

const vertex = `#version 300 es
void main(){
	vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
	gl_Position = vec4(p, 0., 1.);
}`

const fragment = `#version 300 es
precision highp float;
uniform sampler2D sky, noise, seals;
uniform vec2 size, skyPixels;
uniform float ratio, paperGrain, glassGrain, speckle, hold, calm, natural, seal, smallSeal;
uniform bool now, whole, exposed, ramped;
uniform int count, paperBlend, glassBlend;
uniform float paperOpacity, glassOpacity;
uniform vec4 panes[${PANES}], skyBox, words;
uniform vec3 page, ink, shade, ramp[4], mean, spread;
out vec4 pixel;
const vec3 Y = vec3(.2126, .7152, .0722);

vec3 toLinear(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSrgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-.055, step(.0031308, c)); }
vec3 cubeRoot(vec3 v){ return sign(v)*pow(abs(v), vec3(1./3.)); }
vec3 toLab(vec3 c){
	vec3 l = cubeRoot(vec3(
		dot(c, vec3(.4122214708, .5363325363, .0514459929)),
		dot(c, vec3(.2119034982, .6806995451, .1073969566)),
		dot(c, vec3(.0883024619, .2817188376, .6299787005))));
	return vec3(
		dot(l, vec3(.2104542553, .7936177850, -.0040720468)),
		dot(l, vec3(1.9779984951, -2.4285922050, .4505937099)),
		dot(l, vec3(.0259040371, .7827717662, -.8086757660)));
}
vec3 fromLab(vec3 c){
	vec3 l = vec3(
		c.x + .3963377774*c.y + .2158037573*c.z,
		c.x - .1055613458*c.y - .0638541728*c.z,
		c.x - .0894841775*c.y - 1.2914855480*c.z);
	l = l*l*l;
	return vec3(
		dot(l, vec3(4.0767416621, -3.3077115913, .2309699292)),
		dot(l, vec3(-1.2684380046, 2.6097574011, -.3413193965)),
		dot(l, vec3(-.0041960863, -.7034186147, 1.7076147010)));
}

// The library's grain: the noise's own colors and alpha through a CSS blend.
vec3 blended(vec3 base, vec4 n, int kind, float opacity){
	vec3 s = n.rgb, b;
	if(kind == 0) b = base*s;
	else if(kind == 1) b = base + s - base*s;
	else {
		vec3 d = mix(((16.*base-12.)*base+4.)*base, sqrt(base), step(.25, base));
		b = mix(base-(1.-2.*s)*base*(1.-base), base+(2.*s-1.)*(d-base), step(.5, s));
	}
	return mix(base, b, n.a*opacity);
}
vec3 grained(vec3 linear, vec3 n, float strength){
	if(strength <= 0.) return linear;
	vec3 z = (n-mean)/spread;
	float k = strength*.01;
	vec3 lab = toLab(linear);
	lab.x += dot(z, vec3(.299, .587, .114))*k*1.49;
	lab.y += (z.r-z.g)*.28*k*speckle;
	lab.z += ((z.r+z.g)*.5-z.b)*.28*k*speckle;
	return clamp(fromLab(lab), 0., 1.);
}
// Bends x under a ceiling, leaving the lower half as it was.
float knee(float x, float top){
	float k = top*.5;
	return x < k ? x : k + (top-k)*(1.-exp(-(x-k)/(top-k)));
}
// Moves the luminance alone. Darkening in light would drain the color and
// lightening toward white would fog it, so the hue and most of the chroma stay.
vec3 held(vec3 c, float amount){
	if(hold <= 0. || amount <= 0.) return c;
	float l = dot(c, Y), i = dot(ink, Y), to;
	// A day sky is all far above the ceiling, and a knee would press it flat.
	if(i > .4){
		float top = max(.002, (i+.05)/hold-.05);
		to = exposed ? min(l, top*pow(l, .75)) : min(l, knee(l, top));
	}
	else to = max(l, 1.-knee(1.-l, max(.002, 1.-(hold*(i+.05)-.05))));
	to = mix(l, to, amount);
	vec3 lab = toLab(c);
	float was = pow(max(l, 1e-5), 1./3.), now = pow(max(to, 1e-5), 1./3.);
	// Near black there is no color to scale, so the lightness is set outright.
	float next = mix(now, lab.x*now/was, smoothstep(.002, .03, l));
	if(now < was){
		// A white cloud has no color to keep, and goes brown if what little it
		// has is kept. It takes the palette's tile color as it darkens.
		float vivid = smoothstep(.06, .14, length(lab.yz));
		lab.yz *= mix(now/was, 1., .55*vivid);
		lab.yz = mix(lab.yz, toLab(toLinear(shade)).yz, (1.-vivid)*min(1., (1.-now/was)*2.2));
	}
	return clamp(fromLab(vec3(next, lab.yz)), 0., 1.);
}
vec3 skyAt(vec2 uv, float blur){
	if(blur < .5) return texture(sky, uv).rgb;
	// Three rings over a small mip: soft, and no squares in it.
	float lod = max(0., log2(blur*.55));
	vec3 sum = textureLod(sky, uv, lod).rgb;
	for(int i = 0; i < 18; i++){
		float a = float(i)*2.399963, r = sqrt((float(i)+.5)/18.)*blur;
		sum += textureLod(sky, uv+vec2(cos(a), sin(a))*r/skyPixels, lod).rgb;
	}
	return sum/19.;
}
void main(){
	vec2 p = vec2(gl_FragCoord.x, size.y-gl_FragCoord.y);
	int pane = -1;
	for(int i = 0; i < count; i++){
		vec4 b = panes[i];
		if(p.x >= b.x && p.y >= b.y && p.x < b.x+b.z && p.y < b.y+b.w){ pane = i; break; }
	}
	ivec2 tile = textureSize(noise, 0);
	if(pane < 0){
		vec4 n = texelFetch(noise, ivec2(p)%tile, 0);
		vec3 c = now ? toLinear(blended(page, n, paperBlend, paperOpacity)) : grained(toLinear(page), n.rgb, paperGrain);
		pixel = vec4(toSrgb(c), 1.);
		return;
	}
	// Each pane has its own piece of grain, fixed to the glass.
	vec4 n = texelFetch(noise, (ivec2(p-panes[pane].xy)+ivec2(331, 173)*(pane+1))%tile, 0);
	vec2 uv = (p-skyBox.xy)/skyBox.zw;
	vec2 gap = max(abs(p-words.xy-words.zw*.5)-words.zw*.5, 0.);
	float reach = max(60.*ratio, words.w*.95);
	float far = clamp(length(gap)/reach, 0., 1.);
	float near = whole ? 1. : 1.-far*far*far*(far*(far*6.-15.)+10.);
	vec3 raw = skyAt(uv, now ? 0. : calm*ratio*near);
	vec3 c = toLinear(raw);
	if(now ? ramped : natural < 1.){
		float t = dot(raw, Y);
		if(dot(ramp[0]-ramp[3], Y) > 0.) t = 1.-t;
		float x = clamp(t, 0., 1.)*3.;
		int i = min(2, int(x));
		c = mix(toLinear(mix(ramp[i], ramp[i+1], x-float(i))), now ? vec3(0.) : c, now ? 0. : natural);
	}
	vec4 cut = texture(seals, p/size);
	vec2 px = vec2(0., .9*ratio)/size;
	if(now){
		vec3 s = mix(toSrgb(c), page, (cut.r+cut.g)*.26);
		s = blended(s, n, glassBlend, glassOpacity*(1.-cut.r-cut.g));
		pixel = vec4(s, 1.);
		return;
	}
	c = held(c, near);
	float steps = cut.r*seal+cut.g*smallSeal;
	if(seal > 0.){
		vec3 lab = toLab(c), paper = toLab(toLinear(page));
		vec4 under = texture(seals, p/size-px), over = texture(seals, p/size+px);
		float lip = (under.r-over.r)*seal+(under.g-over.g)*smallSeal;
		lab.x += (paper.x < .5 ? -1. : 1.)*steps*.01+lip*.006;
		lab.yz = mix(lab.yz, paper.yz, .25*(cut.r+cut.g));
		c = clamp(fromLab(lab), 0., 1.);
	}
	c = grained(c, n.rgb, glassGrain*(1.-.85*(cut.r+cut.g)));
	pixel = vec4(toSrgb(c), 1.);
}`

const BLENDS = [`multiply`, `screen`, `soft-light`]

type Noise = { canvas: HTMLCanvasElement; mean: Rgb; spread: Rgb }
const noises = new Map<string, Promise<Noise>>()

/** The library's tile of noise at this screen's density, and its statistics. */
export function noiseAt(ratio: number, coarse: number): Promise<Noise> {
	const key = `${ratio} ${coarse}`
	const known = noises.get(key)
	if (known) return known
	const made = (async () => {
		const side = Math.round(1024 * ratio)
		const image = new Image(side, side)
		image.src = grainImage(
			coarse === 1 ? {} : { frequency: 0.65 / coarse },
		).slice(5, -2)
		await image.decode()
		const canvas = document.createElement(`canvas`)
		canvas.width = canvas.height = side
		const ctx = canvas.getContext(`2d`, { willReadFrequently: true })
		if (!ctx) throw new Error(`No 2d canvas`)
		ctx.drawImage(image, 0, 0, side, side)
		const { data } = ctx.getImageData(0, 0, 512, 512)
		const stats = [0, 1, 2].map((channel) => {
			let sum = 0
			let squares = 0
			for (let i = channel; i < data.length; i += 4) {
				const value = (data[i] ?? 0) / 255
				sum += value
				squares += value * value
			}
			const count = data.length / 4
			const mean = sum / count
			return [mean, Math.sqrt(squares / count - mean * mean)] as const
		})
		return {
			canvas,
			mean: stats.map(([mean]) => mean) as Rgb,
			spread: stats.map(([, spread]) => spread) as Rgb,
		}
	})()
	noises.set(key, made)
	return made
}

export function hexToRgb(hex: string): Rgb {
	return [1, 3, 5].map(
		(at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255,
	) as Rgb
}
const toLinear = (v: number) =>
	v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => toLinear(i / 255))
const luminance = ([r, g, b]: Rgb) =>
	0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)

export type Press = NonNullable<ReturnType<typeof press>>

export function press(canvas: HTMLCanvasElement) {
	const gl = canvas.getContext(`webgl2`, {
		alpha: false,
		antialias: false,
		depth: false,
	})
	if (!gl) return null
	const program = gl.createProgram()
	for (const [type, source] of [
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment],
	] as const) {
		const shader = gl.createShader(type) as WebGLShader
		gl.shaderSource(shader, source)
		gl.compileShader(shader)
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
			throw new Error(gl.getShaderInfoLog(shader) ?? `Shader`)
		gl.attachShader(program, shader)
	}
	gl.linkProgram(program)
	gl.useProgram(program)
	const places = new Map<string, WebGLUniformLocation | null>()
	const at = (name: string) => {
		if (!places.has(name))
			places.set(name, gl.getUniformLocation(program, name))
		return places.get(name) ?? null
	}
	gl.uniform1i(at(`sky`), 0)
	gl.uniform1i(at(`noise`), 1)
	gl.uniform1i(at(`seals`), 2)

	const texture = (unit: number, smooth: boolean, repeat = false) => {
		const made = gl.createTexture()
		gl.activeTexture(gl.TEXTURE0 + unit)
		gl.bindTexture(gl.TEXTURE_2D, made)
		const filter = smooth ? gl.LINEAR : gl.NEAREST
		gl.texParameteri(
			gl.TEXTURE_2D,
			gl.TEXTURE_MIN_FILTER,
			unit === 0 ? gl.LINEAR_MIPMAP_LINEAR : filter,
		)
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
		const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
		return made
	}
	const skies: { texture: WebGLTexture; w: number; h: number }[] = []
	texture(1, false, true)
	texture(2, true)
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
	const upload = (unit: number, source: HTMLCanvasElement) => {
		gl.activeTexture(gl.TEXTURE0 + unit)
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
	}
	let ready = false
	let ratio = 1

	return {
		get ratio() {
			return ratio
		},
		size(w: number, h: number) {
			ratio = Math.min(2, devicePixelRatio || 1)
			const width = Math.max(1, Math.round(w * ratio))
			const height = Math.max(1, Math.round(h * ratio))
			if (canvas.width !== width) canvas.width = width
			if (canvas.height !== height) canvas.height = height
		},
		/** Keeps one sky per cell, so a dial can redraw without the weather. */
		sky(index: number, source: HTMLCanvasElement) {
			skies[index] ??= { texture: texture(0, true), w: 1, h: 1 }
			const sky = skies[index]
			gl.activeTexture(gl.TEXTURE0)
			gl.bindTexture(gl.TEXTURE_2D, sky.texture)
			upload(0, source)
			gl.generateMipmap(gl.TEXTURE_2D)
			sky.w = source.width
			sky.h = source.height
		},
		noise({ canvas: source, mean, spread }: Noise) {
			upload(1, source)
			gl.uniform3fv(at(`mean`), mean)
			gl.uniform3fv(at(`spread`), spread)
			ready = true
		},
		seals(source: HTMLCanvasElement) {
			upload(2, source)
		},
		draw(cells: Cell[]) {
			if (!ready) return
			const { width, height } = canvas
			gl.enable(gl.SCISSOR_TEST)
			gl.viewport(0, 0, width, height)
			gl.uniform2f(at(`size`), width, height)
			gl.uniform1f(at(`ratio`), ratio)
			const scaled = (box: Box) => box.map((v) => Math.round(v * ratio)) as Box
			cells.forEach((cell, index) => {
				const { look, tokens } = cell
				const [x, y, w, h] = scaled(cell.box)
				gl.scissor(x, height - y - h, w, h)
				const sky = skies[index]
				gl.activeTexture(gl.TEXTURE0)
				if (sky) gl.bindTexture(gl.TEXTURE_2D, sky.texture)
				gl.uniform2f(at(`skyPixels`), sky?.w ?? 1, sky?.h ?? 1)
				const panes = cell.panes.slice(0, PANES)
				gl.uniform1i(at(`count`), sky ? panes.length : 0)
				if (panes.length) gl.uniform4fv(at(`panes[0]`), panes.flatMap(scaled))
				gl.uniform4fv(at(`skyBox`), scaled(cell.sky))
				gl.uniform4fv(at(`words`), scaled(cell.words[0] ?? [-1e4, -1e4, 0, 0]))
				for (const [name, value] of [
					[`paperGrain`, look.paperGrain],
					[`glassGrain`, look.glassGrain],
					[`speckle`, look.speckle],
					// A little over, since grain and drops land on both sides.
					[`hold`, look.hold * 1.1],
					[`calm`, look.calm],
					[`natural`, look.color],
					[`seal`, look.seal],
					[`smallSeal`, look.smallSeal],
					[`paperOpacity`, look.paperGrain ? tokens.paperOpacity : 0],
					[`glassOpacity`, look.glassGrain ? tokens.glassOpacity : 0],
				] as const)
					gl.uniform1f(at(name), value)
				for (const [name, value] of [
					[`now`, look.now],
					[`whole`, look.whole],
					[`exposed`, look.exposed],
					[`ramped`, cell.ramped],
					[`paperBlend`, BLENDS.indexOf(tokens.paperBlend)],
					[`glassBlend`, BLENDS.indexOf(tokens.glassBlend)],
				] as const)
					gl.uniform1i(at(name), Number(value))
				gl.uniform3fv(at(`page`), tokens.page)
				gl.uniform3fv(at(`shade`), tokens.shade)
				gl.uniform3fv(at(`ink`), tokens.ink.map(toLinear))
				gl.uniform3fv(at(`ramp[0]`), tokens.ramp.flat())
				gl.drawArrays(gl.TRIANGLES, 0, 3)
			})
		},
		/**
		 * The contrast the worst 2 percent of the ground behind some words has
		 * against their ink, seen through a window about as wide as a stroke.
		 * Call it in the same task as `draw`.
		 */
		contrast({ words, tokens }: Cell): number {
			const ink = luminance(tokens.ink) + 0.05
			const bins = new Uint32Array(2200)
			let total = 0
			for (const box of words) {
				const [x, y, w, h] = box.map((v) => Math.round(v * ratio)) as Box
				if (w < 8 || h < 8) continue
				const data = new Uint8Array(w * h * 4)
				gl.readPixels(
					x,
					canvas.height - y - h,
					w,
					h,
					gl.RGBA,
					gl.UNSIGNED_BYTE,
					data,
				)
				const side = ratio > 1 ? 4 : 2
				for (let top = 0; top + side <= h; top += side)
					for (let left = 0; left + side <= w; left += side) {
						let sum = 0
						for (let j = 0; j < side; j++)
							for (let i = 0; i < side; i++) {
								const o = ((top + j) * w + left + i) * 4
								sum +=
									0.2126 * (LINEAR[data[o] ?? 0] ?? 0) +
									0.7152 * (LINEAR[data[o + 1] ?? 0] ?? 0) +
									0.0722 * (LINEAR[data[o + 2] ?? 0] ?? 0)
							}
						const ground = sum / (side * side) + 0.05
						const found = Math.max(ink / ground, ground / ink)
						const bin = Math.min(2199, Math.floor(found * 100))
						bins[bin] = (bins[bin] ?? 0) + 1
						total++
					}
			}
			let seen = 0
			for (let bin = 0; bin < bins.length; bin++) {
				seen += bins[bin] ?? 0
				if (seen > total * 0.02) return bin / 100
			}
			return 0
		},
		stop() {
			gl.getExtension(`WEBGL_lose_context`)?.loseContext()
		},
	}
}
