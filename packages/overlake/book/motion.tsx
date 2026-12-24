import { PushButton } from "../src/PushButton.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import type { ChapterText } from "./chapters.ts"
import { HoldTile } from "./HoldTile.tsx"
import { MotionStage } from "./MotionStage.tsx"
import { WrongButton } from "./WrongButton.tsx"

export const MOTION: ChapterText<`motion`> = {
	opening: [
		`Motion here does a job. It says where something came from, where it went, and that a press was felt. Then it is over.`,
		`Press play on these as often as you like. If your computer is set to show less motion, they will arrive without moving, as the last rule says they should.`,
	],
	rules: {
		where: {
			why: [
				`Someone who saw the page turn like a door knows that there is a way back through it. Someone who saw it slide aside knows that they are beside where they were, and not further in. Nobody has to read anything to know it.`,
			],
			well: {
				see: `The list swings away on its left edge, and the letter swings in behind it. That is one step further in.`,
				draw: () => <MotionStage play="turnstile" />,
			},
			badly: {
				see: `They spin. It is lively, and it says nothing about where you are now.`,
				draw: () => <MotionStage play="spin" />,
			},
			kept: `TurnstileView goes deeper and back. PivotView goes sideways. MessageBox tips in over the page.`,
		},
		pace: {
			why: [
				`What arrives has to be looked at, so it takes a little longer, and slows down as it gets there. What leaves has been seen, so it goes quicker, and speeds up as it goes.`,
				`Both are short enough that someone who does it a hundred times a day does not wait for it.`,
			],
			well: {
				see: `Six tenths of a second for the two of them. It is quick, and it can still be followed.`,
				draw: () => <MotionStage play="pace" />,
			},
			badly: {
				see: `The same move in two and a half seconds, at one speed. It was nice the first time.`,
				draw: () => <MotionStage play="slow" />,
			},
			except: `Larger moves have their own times. A panorama takes 800 milliseconds, a live tile 850, and one sky fades into the next in 1600.`,
			kept: `--duration-enter, --duration-exit, --ease-enter and --ease-exit.`,
		},
		first: {
			why: [
				`People can follow one thing at a time. If two pages move at once, neither is seen, and for a moment there are two of everything.`,
			],
			well: {
				see: `The list has left before the letter comes.`,
				draw: () => <MotionStage play="in-turn" />,
			},
			badly: {
				see: `They pass each other. In the middle there is half of each.`,
				draw: () => <MotionStage play="at-once" />,
			},
			except: `What was pressed may stay for a tenth of a second after the rest, so that it is seen to be what was chosen.`,
			kept: `TurnstileView and PivotView wait for the old page before they bring the new one.`,
		},
		press: {
			why: [
				`The press is the one moment when somebody is certainly looking. If nothing happens under the finger, they press again.`,
				`This is only the answer to the press. What was asked for may take longer, and then the page says so.`,
			],
			well: {
				see: `Press and hold. It has changed before you can let go.`,
				draw: () => (
					<ButtonLine>
						<PushButton>send</PushButton>
					</ButtonLine>
				),
			},
			badly: {
				see: `Press it. It answers half a second after it was asked, and by then you have pressed it again.`,
				draw: () => (
					<ButtonLine>
						<WrongButton fault="late">send</WrongButton>
					</ButtonLine>
				),
			},
			kept: `Buttons turn over while they are pressed. Tiles tilt toward the finger, and so does anything else that is given tilt.`,
		},
		still: {
			why: [
				`A tile that turns while it is being read takes the sentence with it. One that turns as it is about to be pressed is no longer the thing somebody aimed at.`,
			],
			well: {
				see: `Leave it alone and it turns now and then. Put a pointer on it, and it waits for you.`,
				draw: () => <HoldTile holds />,
			},
			badly: {
				see: `It turns when it likes, under the pointer or not.`,
				draw: () => <HoldTile holds={false} />,
			},
		},
		less: {
			why: [
				`Moving screens make some people ill, and they have told their computer so. They still need to know where they are and what has changed. Take away the movement, and leave everything that it was carrying.`,
			],
			well: {
				see: `As it is for someone who asked for less. The letter is there at once.`,
				draw: () => <MotionStage play="none" />,
			},
			badly: {
				see: `The movement was taken away, and the letter had been waiting for the movement.`,
				draw: () => <MotionStage play="lost" />,
			},
			kept: `When less motion is asked for, the duration tokens fall to a millisecond.`,
		},
	},
}
