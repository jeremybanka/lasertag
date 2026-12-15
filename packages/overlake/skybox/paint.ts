import { ice, particles } from "./glass.ts"
import { randomSource, ridges } from "./landscape.ts"
import { screen, sky } from "./sky.ts"
import { flurry, points, rainGlass, windowView } from "./weather.ts"

export const skies = ["rain", "snow", "dawn", "dusk"] as const
export type Sky = (typeof skies)[number]

/** Create once per canvas. Draw with elapsed seconds, then stop to release GPU resources. */
export function paint(canvas: HTMLCanvasElement) {
	const context = canvas.getContext("webgl2", {
		antialias: false,
		depth: false,
		alpha: false,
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
		for (const [i, name] of ["randomMap", "land", "sky", "frost"].entries())
			gl.uniform1i(gl.getUniformLocation(p, name), i)
		return {
			program: p,
			size: gl.getUniformLocation(p, "size"),
			time: gl.getUniformLocation(p, "time"),
			scene: gl.getUniformLocation(p, "scene"),
			landscape: gl.getUniformLocation(p, "landscape"),
		}
	}
	const horizon = program(screen, sky)
	const view = program(screen, windowView)
	const drops = program(points, rainGlass)
	const flakes = program(points, flurry)
	const buffer = gl.createBuffer()
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
	gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
	const textures = Array.from({ length: 4 }, (_, index) => {
		const tex = gl.createTexture()
		gl.activeTexture(gl.TEXTURE0 + index)
		gl.bindTexture(gl.TEXTURE_2D, tex)
		gl.texParameteri(
			gl.TEXTURE_2D,
			gl.TEXTURE_MIN_FILTER,
			index === 2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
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
	gl.bindFramebuffer(gl.FRAMEBUFFER, target)
	gl.framebufferTexture2D(
		gl.FRAMEBUFFER,
		gl.COLOR_ATTACHMENT0,
		gl.TEXTURE_2D,
		textures[2]!,
		0,
	)
	gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
	let field: ReturnType<typeof particles> | undefined
	let current: Sky | undefined
	let showLand = true
	let frozen = false
	return {
		draw(scene: Sky, time: number, landscape = true) {
			const ratio = Math.min(
				devicePixelRatio,
				2,
				1920 / Math.max(1, canvas.clientWidth),
				1440 / Math.max(1, canvas.clientHeight),
			)
			const w = Math.max(1, Math.round(canvas.clientWidth * ratio))
			const h = Math.max(1, Math.round(canvas.clientHeight * ratio))
			const use = (pass: ReturnType<typeof program>) => {
				gl.useProgram(pass.program)
				gl.uniform2f(pass.size, w, h)
				gl.uniform1f(pass.time, time)
				gl.uniform1i(pass.scene, skies.indexOf(scene))
				gl.uniform1i(pass.landscape, Number(landscape))
			}
			const resized = canvas.width !== w || canvas.height !== h
			if (!current || resized) {
				frozen = false
				canvas.width = w
				canvas.height = h
				gl.viewport(0, 0, w, h)
				gl.activeTexture(gl.TEXTURE1)
				gl.texImage2D(
					gl.TEXTURE_2D,
					0,
					gl.RGBA,
					gl.RGBA,
					gl.UNSIGNED_BYTE,
					ridges(w, h),
				)
				gl.activeTexture(gl.TEXTURE2)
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
			// Bake the expensive cloud deck only when the view changes. Its mip
			// chain supplies both the defocused window and the sharp droplet lenses.
			if (resized || current !== scene || showLand !== landscape) {
				showLand = landscape
				current = scene
				field =
					scene === "rain" || scene === "snow"
						? particles(w / h, scene === "rain")
						: undefined
				if (scene === "snow" && !frozen) {
					gl.activeTexture(gl.TEXTURE3)
					gl.texImage2D(
						gl.TEXTURE_2D,
						0,
						gl.RGBA,
						gl.RGBA,
						gl.UNSIGNED_BYTE,
						ice(w, h),
					)
					frozen = true
				}
				gl.bindFramebuffer(gl.FRAMEBUFFER, target)
				use(horizon)
				gl.drawArrays(gl.TRIANGLES, 0, 3)
				gl.bindFramebuffer(gl.FRAMEBUFFER, null)
				gl.activeTexture(gl.TEXTURE2)
				gl.generateMipmap(gl.TEXTURE_2D)
			}
			use(view)
			gl.drawArrays(gl.TRIANGLES, 0, 3)
			if (field) {
				use(scene === "rain" ? drops : flakes)
				const data = field(time)
				gl.enableVertexAttribArray(0)
				gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW)
				gl.enable(gl.BLEND)
				gl.drawArrays(gl.POINTS, 0, data.length / 4)
				gl.disable(gl.BLEND)
				gl.disableVertexAttribArray(0)
			}
		},
		stop() {
			gl.deleteBuffer(buffer)
			gl.deleteFramebuffer(target)
			for (const tex of textures) gl.deleteTexture(tex)
			for (const p of programs) gl.deleteProgram(p)
		},
	}
}
