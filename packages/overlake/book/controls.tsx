import { ListPicker } from "../src/ListPicker.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { TextBox } from "../src/TextBox.tsx"
import { ToggleSwitch } from "../src/ToggleSwitch.tsx"
import { BoardSketch } from "./BoardSketch.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import type { ChapterText } from "./chapters.ts"
import { HoverPlate } from "./HoverPlate.tsx"
import { RowSketch } from "./RowSketch.tsx"
import { WrongButton } from "./WrongButton.tsx"
import { WrongText } from "./WrongText.tsx"

export const CONTROLS: ChapterText<`controls`> = {
	opening: [
		`overlake has one control for each job. If you know which job it is, you know which control, and somebody who has used one overlake application can use the next.`,
		`This chapter is about choosing between them. What is written on them has the next chapter to itself.`,
	],
	rules: {
		pressable: {
			why: [
				`Flat things look alike, so the few signs there are have to be kept honest. An outline, a ring or a tile means that it can be pressed. If something that cannot be pressed has an outline, people learn to try everything.`,
			],
			well: {
				see: `One outline, and one thing to press.`,
				draw: () => (
					<>
						<TextBlock>Sent at 09:41</TextBlock>
						<ButtonLine>
							<PushButton>answer</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `The other way round. The time looks like a button, and the button looks like the time.`,
				draw: () => (
					<>
						<WrongText fault="pressable">Sent at 09:41</WrongText>
						<TextBlock>answer</TextBlock>
					</>
				),
			},
			except: `Content that opens, such as a row or a tile, has no outline. It is known by its place in a list of others like it, and it gives way when it is pressed.`,
		},
		hover: {
			why: [
				`A finger cannot rest on a screen without pressing it, and a keyboard has no pointer. Whatever waits for a pointer is missing for both, and they are not told that anything is missing.`,
			],
			well: {
				see: `The commands are there before anybody looks for them.`,
				draw: () => <HoverPlate hidden={false} />,
			},
			badly: {
				see: `They are there if a pointer rests on the letter. Without one, there is an empty space.`,
				draw: () => <HoverPlate hidden />,
			},
			except: `On the desk, a pointer resting on a row brings out the keys for it. The same commands are always in the palette.`,
		},
		"sky-hover": {
			why: [
				`Grey is what a control turns when it is off. Under a pointer it should be at its most alive, so it opens, and the weather outside is behind it.`,
			],
			well: {
				see: `Rest a pointer on it. The sky is in the empty part of the button, and the outline stays.`,
				draw: () => (
					<ButtonLine>
						<PushButton>answer</PushButton>
					</ButtonLine>
				),
			},
			badly: {
				see: `Rest a pointer on this one. It looks as though it has just been turned off.`,
				draw: () => (
					<ButtonLine>
						<WrongButton fault="grey">answer</WrongButton>
					</ButtonLine>
				),
			},
			except: `What is filled with the accent stays filled, and the sky is in the gap around it. A word that is a link is underlined.`,
			kept: `Buttons, check boxes, radio buttons, switches and sliders do it. SkyWindow does it for a control of yours.`,
		},
		size: {
			why: [
				`A fingertip covers about a centimeter, and it hides what it is about to press. Two things closer than that are a guess, and the guess is worse on a train.`,
			],
			well: {
				see: `Each letter is as tall as a fingertip, and there are fewer of them in view.`,
				draw: () => (
					<>
						<ListRow
							primary="Ana Ferreira"
							secondary="The winter timetable"
							onClick={() => {}}
						/>
						<ListRow
							primary="Kofi Mensah"
							secondary="The lift again"
							onClick={() => {}}
						/>
					</>
				),
			},
			badly: {
				see: `Both, in the room of one. A finger on either is on both.`,
				draw: () => (
					<RowSketch
						tight
						rows={[
							{ text: `Ana Ferreira`, tail: `The winter timetable` },
							{ text: `Kofi Mensah`, tail: `The lift again` },
						]}
					/>
				),
			},
			except: `With a mouse the desk’s rows are lower, so that more are in view. They grow where there is a finger.`,
			kept: `--touch-target, 72 reference pixels, is the least height of a row, a check box, a switch and an icon button.`,
		},
		count: {
			why: [
				`Showing every choice is best, for as long as there is room to. Two that are on and off are a switch. From two to seven are radio buttons, side by side or one under another. Past that they are a list that opens.`,
				`A slider is for an amount, where nobody minds which exact number they get. With fewer than four places to stop, it is radio buttons again.`,
			],
			well: {
				see: `It is on or off. You can see which, and one press changes it.`,
				draw: () => <ToggleSwitch header="Ringer" defaultChecked />,
			},
			badly: {
				see: `The same two choices, in a list. It takes two presses, and the other choice is hidden until the first.`,
				draw: () => <ListPicker header="Ringer" items={[`On`, `Off`]} />,
			},
			except: `Several that can be chosen together are check boxes, however many there are.`,
		},
		wrong: {
			why: [
				`Somebody who typed 12 meant something by it. If it turns into 8 on its own, they will either not notice, or notice and not know why. Leave what they wrote, and say what is wrong with it.`,
				`Better still is a wrong value that cannot be reached. A slider ends, a picker lists only the days there are, and a number being dragged stops at its limit. The person feels the stop, so there is nothing to explain.`,
			],
			well: {
				see: `The 12 is still there to be corrected, and the reason is under it.`,
				draw: () => (
					<TextBox
						header="Seats"
						defaultValue="12"
						invalid="This coach has 8 seats."
					/>
				),
			},
			badly: {
				see: `12 was typed here too. Now it says 8, and four people have no seat.`,
				draw: () => <TextBox header="Seats" defaultValue="8" />,
			},
			except: `Stop a value while a hand or a key is moving it. Once somebody has typed or pasted one, it is too late to stop, and it has to be explained.`,
		},
		hand: {
			why: [
				`People move things by taking hold of them. If a card sits in a column, they will try to carry it to the next, and if nothing happens they decide that it cannot be moved at all.`,
				`Carrying is hard for some hands, and impossible with a keyboard. So whatever can be moved by hand can be moved by a command as well.`,
			],
			well: {
				see: `Take hold of the card and carry it across. Or press the button.`,
				draw: () => <BoardSketch movable />,
			},
			badly: {
				see: `The button works. The card looks as though it could be carried, and it cannot.`,
				draw: () => <BoardSketch movable={false} />,
			},
			kept: `The desk’s columns can be dragged wider. The same drag is in overlake/foundations, for whatever you want to have carried.`,
		},
	},
}
