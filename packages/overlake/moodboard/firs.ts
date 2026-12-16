import type { FirOptions } from "../src/firs.ts"
import { firShape } from "../src/firs.ts"

/** The stand as one canvas path, to fill in any color. */
export function firPath(options: FirOptions): Path2D {
	const { path, transform, ground } = firShape(options)
	const [cell, x, y] = transform
	const turned = new Path2D()
	turned.addPath(
		new Path2D(path),
		new DOMMatrix().rotateSelf(45).scaleSelf(cell, cell).translateSelf(x, y),
	)
	if (ground) turned.rect(ground.x, ground.y, ground.width, ground.height)
	return turned
}
