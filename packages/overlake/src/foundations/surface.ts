/**
 * Which of Metro's two surfaces a behavior is for.
 *
 * - `phone`: the Metro language for a touch screen held in the hand, as the
 *   library restates it for a browser. A finger presses, holds and flicks; the
 *   back button closes what is on top; keys are a courtesy, and the arrows are
 *   all of them.
 * - `desk`: the same language re-derived for a mouse, a keyboard and a
 *   trackpad (`overlake/desk`). The pointer and the keys move one cursor;
 *   single keys under the left hand act with no mode to enter; a wheel clicks
 *   and a trackpad carries; motion is sized to the input; a question is asked
 *   where you are looking and the keys go back there afterwards.
 */
export type Surface = `desk` | `phone`

/**
 * What every attachment returns: change its options, or take it off. A
 * component calls the attachment from `ref` and disposes it in `onCleanup`.
 */
export type Binding<Options> = {
	update(options: Options): void
	dispose(): void
}
