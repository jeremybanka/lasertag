import type { Children } from "@atom.io/spa"
import { render } from "@atom.io/spa"
import { floatingCapability } from "@atom.io/spa/floating"
import type { StoryObj } from "@storybook/react-vite"
import type { ReactElement } from "react"
import { createElement, useEffect, useRef } from "react"

/**
 * Storybook is a React application; the library is not. This is the only
 * React component in the package: a host element that mounts an SPA view when
 * the story appears and disposes it when the story leaves.
 */
function SpaStage(props: { view: () => Children }): ReactElement {
	const host = useRef<HTMLElement>(null)
	useEffect(() => {
		// Floating UI places anything that hangs off another element.
		const root = render(props.view, host.current as HTMLElement, {
			capabilities: [floatingCapability()],
		})
		return () => {
			root.dispose()
		}
	}, [props.view])
	return createElement(`spa-stage`, { ref: host })
}

/**
 * A story that mounts one SPA view. The view is mounted afresh when the
 * palette changes, so a demo that picks artwork to suit the palette picks
 * again.
 */
export function stage(view: () => Children): StoryObj {
	return {
		render: (_, context) =>
			createElement(SpaStage, {
				view,
				key: String(context.globals[`palette`]),
			}),
	}
}
