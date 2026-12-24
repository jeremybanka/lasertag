// cspell:ignore Etra
import { FormButton } from "../src/desk/FormButton.tsx"
import { IconButton } from "../src/IconButton.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { TextBox } from "../src/TextBox.tsx"
import { BarSketch } from "./BarSketch.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import { BackPlate } from "./BackPlate.tsx"
import type { ChapterText } from "./chapters.ts"
import { PhoneSketch } from "./PhoneSketch.tsx"

const letters = () => (
	<>
		<ListRow primary="Ana Ferreira" secondary="The winter timetable" />
		<ListRow primary="Kofi Mensah" secondary="The lift again" />
	</>
)

export const KEYS: ChapterText<`keys`> = {
	opening: [
		`Somebody who works in one application all day stops looking at its buttons. Keys are for them. Nobody else should have to know that there are any.`,
	],
	rules: {
		same: {
			why: [
				`Hands remember better than people do. If z is undo in every application but one, it is in that one that somebody will lose something.`,
				`Moving is WASD, HJKL or the arrows. Turning the view is q and e. After that: z is undo, and with Shift it does the thing again. Escape goes back. x takes away, c copies, v picks. The backtick, or p, opens the palette, and the figures are the person’s own. To a question, v is yes and c is no.`,
			],
			well: {
				see: `Someone who has never seen this application knows both already.`,
				draw: () => (
					<BarSketch
						name="letters"
						keys={[
							[`z`, `undo`],
							[`x`, `throw out`],
						]}
					/>
				),
			},
			badly: {
				see: `Here z makes things bigger, and x sends the page to a file. Both are good words for it, and both hands will be wrong.`,
				draw: () => (
					<BarSketch
						name="letters"
						keys={[
							[`z`, `zoom`],
							[`x`, `export`],
						]}
					/>
				),
			},
			except: `Every other key is the application’s to give.`,
			kept: `A command says what its role is, and is given the keys for it. An application that puts one of those keys on anything else does not start.`,
		},
		back: {
			why: [
				`Undo, on z, changes something: what was done is no longer done. Back, on Escape, changes nothing. It leaves what is open, and everything is as it was. No, on c, is an answer to a question, or the way out of a choice that has not been made.`,
				`Sometimes no and back come to the same. When a question is open, both close it and nothing is done, so Escape says no as well. Undo is never either of them.`,
			],
			well: {
				see: `The letter that was thrown out is one key away, and so is the list.`,
				draw: () => (
					<BarSketch
						name="letter"
						done="Ana Ferreira, thrown out"
						keys={[
							[`z`, `undo`],
							[`esc`, `back`],
						]}
					/>
				),
			},
			badly: {
				see: `z goes back to the list. Somebody pressed it to have the letter again, and is looking at a list without it.`,
				draw: () => (
					<BarSketch
						name="letter"
						done="Ana Ferreira, thrown out"
						keys={[[`z`, `back`]]}
					/>
				),
			},
			except: `On a phone, back is the phone’s own.`,
			kept: `undo and back are roles that a command can have, each with its own key. An application that puts Escape or z on anything else does not start.`,
		},
		deeper: {
			why: [
				`Opening a letter over a list goes deeper. The list is covered, and back comes out to it. Turning to the next letter goes sideways, and so does turning to another view. If each of those were a step too, somebody who had read forty letters would press back forty times to get out.`,
				`It is the difference that motion shows, where deeper is a turnstile and sideways is a pivot. If you are not sure which it is, ask whether what they were looking at has been covered.`,
			],
			well: {
				see: `Open a letter, go on to the next two, and press back once. You are out.`,
				draw: () => <BackPlate retraces={false} />,
			},
			badly: {
				see: `Do the same here. Back goes through every letter again on its way out.`,
				draw: () => <BackPlate retraces />,
			},
			except: `On a desk a record opens beside its list and covers nothing, so the browser’s own back has no step to take. Escape still closes it.`,
		},
		button: {
			why: [
				`A key is a shorter way to something that is already there. If it is the only way, then the people who do not know it, or have no keyboard, do not have the command at all.`,
				`With a name it can also be found, by typing any part of it into the palette.`,
			],
			well: {
				see: `It can be read and pressed, and it teaches its own key.`,
				draw: () => (
					<ButtonLine>
						<FormButton hint="f">file</FormButton>
					</ButtonLine>
				),
			},
			badly: {
				see: `A sentence, about something that is not on the page.`,
				draw: () => <TextBlock>Press f to file this letter.</TextBlock>,
			},
			kept: `On the desk a command has a label before it can have a key. The keys named on the bar are buttons too.`,
		},
		figures: {
			why: [
				`What somebody does all day is different for each of them, and no application can guess it. Ten places are left empty, on the easiest keys to find, and each person fills them.`,
			],
			well: {
				see: `Three things that this person does all day, in the order they like.`,
				draw: () => (
					<BarSketch
						name="letters"
						pins={[`answer`, `file`, `read all`]}
						keys={[[`p`, `palette`]]}
					/>
				),
			},
			badly: {
				see: `Three things that the application hopes somebody will press.`,
				draw: () => (
					<BarSketch
						name="letters"
						pins={[`what’s new`, `invite`, `upgrade`]}
						keys={[[`p`, `palette`]]}
					/>
				),
			},
			except: `An application may fill them the first time. After that they are not its to change.`,
			kept: `The desk keeps what was pinned. With Shift there are ten more.`,
		},
		phone: {
			why: [
				`A key named on a phone is something to read that cannot be used, in the place where there is the least room to read.`,
			],
			well: {
				see: `The same two commands, as things to press.`,
				draw: () => (
					<PhoneSketch
						foot={
							<>
								<IconButton icon="undo" label="undo" />
								<IconButton icon="delete" label="throw out" />
							</>
						}
					>
						{letters()}
					</PhoneSketch>
				),
			},
			badly: {
				see: `There is no z to press, and no x.`,
				draw: () => (
					<PhoneSketch
						foot={
							<>
								<TextBlock>z undo</TextBlock>
								<TextBlock>x throw out</TextBlock>
							</>
						}
					>
						{letters()}
					</PhoneSketch>
				),
			},
			except: `It is the keyboard that decides, and not the width. A narrow window on a computer still has keys.`,
			kept: `The desk hides the names of keys where the pointer is a finger.`,
		},
		typing: {
			why: [
				`Keys that are a single letter are quick, and they are everywhere in a sentence. The moment somebody is writing, all of them have to stop.`,
			],
			well: {
				see: `“Extra trains on Friday.” Nothing happened but the words.`,
				draw: () => (
					<TextBox
						header="Answer to Ana Ferreira"
						value="Extra trains on Friday"
					/>
				),
			},
			badly: {
				see: `The same sentence. The x was taken for a command, and Kofi’s letter is gone.`,
				draw: () => (
					<>
						<TextBox
							header="Answer to Ana Ferreira"
							value="Etra trains on Friday"
						/>
						<TextBlock variant="subtle">Kofi Mensah: thrown out</TextBlock>
					</>
				),
			},
			except: `Escape still leaves the field.`,
			kept: `The desk’s keys do nothing while a field has the focus.`,
		},
	},
}
