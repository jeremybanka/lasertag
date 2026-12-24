import { AccentPicker } from "../src/AccentPicker.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { TextBox } from "../src/TextBox.tsx"
import { ToggleSwitch } from "../src/ToggleSwitch.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import type { ChapterText } from "./chapters.ts"
import { IssueSketch } from "./IssueSketch.tsx"
import { PhotoPlate } from "./PhotoPlate.tsx"
import type { SketchedRow } from "./RowSketch.tsx"
import { RowSketch } from "./RowSketch.tsx"
import { SkyPatch } from "./SkyPatch.tsx"
import { WrongGround } from "./WrongGround.tsx"
import { WrongText } from "./WrongText.tsx"

const board = () => (
	<>
		<TextBlock variant="title-2">departures</TextBlock>
		<TextBlock>Night mail, 23:15, platform 4</TextBlock>
		<TextBlock variant="subtle">Quayside line, 23:40, platform 1</TextBlock>
	</>
)

const boardWithButton = () => (
	<>
		{board()}
		<ButtonLine>
			<PushButton variant="accent">buy ticket</PushButton>
		</ButtonLine>
	</>
)

const SERVICES: SketchedRow[] = [
	{ text: `Signals`, dot: `success` },
	{ text: `Lifts`, dot: `error` },
]

const CHORE = { text: `Send out the posters`, tail: `2 days late` }
const RUNNING = { text: `Trains`, tail: `running` }
const BROKEN = { text: `Lifts`, tail: `out of order`, wrong: true } as const

export const LIGHT: ChapterText<`light`> = {
	opening: [
		`A page in overlake is lit by the sky outside. The hour and the weather decide its ground, its ink and its tiles, and one more color, the accent, belongs to the person reading.`,
		`That leaves an application very little to choose. This chapter is about using well what is given.`,
	],
	rules: {
		sky: {
			why: [
				`The weather changes how a room looks without anybody drawing clouds on its walls. A page works the same way. It holds so little of the sky’s color that it reads as paper, or as dark, until it is set beside another.`,
				`A picture of a sky is something to look at, and it puts detail behind every word.`,
			],
			well: {
				see: `Rain, at dusk. Nothing is drawn, and the words have the page to themselves.`,
				draw: () => <SkyPatch palette="rain-dusk">{board()}</SkyPatch>,
			},
			badly: {
				see: `Dusk, as a photograph. The words lie on hills and on cloud, and read differently on each.`,
				draw: () => <WrongGround fault="picture">{board()}</WrongGround>,
			},
			except: `Tiles and bars are skylights, and the sky itself is seen through them.`,
			kept: `followTheSky finds the weather and the hour, and every color token follows.`,
		},
		accent: {
			why: [
				`One color that always means “this is on” or “this is the one” can be found without reading. Each time it is spent on something else, it means a little less.`,
			],
			well: {
				see: `One thing is on, and it is the one with color in it.`,
				draw: () => (
					<>
						<TextBlock variant="title-2">wi-fi</TextBlock>
						<TextBlock>The phone joins a network it knows.</TextBlock>
						<ToggleSwitch header="Networks" defaultChecked />
					</>
				),
			},
			badly: {
				see: `The words have it too. Nothing says which part of this is live.`,
				draw: () => (
					<>
						<WrongText fault="accented">
							<TextBlock variant="title-2">wi-fi</TextBlock>
							<TextBlock>The phone joins a network it knows.</TextBlock>
						</WrongText>
						<ToggleSwitch header="Networks" defaultChecked />
					</>
				),
			},
			except: `A sigil on paper may be drawn in its person’s own color.`,
		},
		red: {
			why: [
				`Something has gone wrong, or will if it is neglected. An error is one kind of danger, and a button that deletes for good is another. So is an urgent issue: nothing may be broken yet, but leaving it would be a catastrophe.`,
				`Red is seen before anything else on a page. So give it at full strength to the smallest thing that can carry it, and let a shape or a word say the same, for somebody who cannot tell red from black.`,
			],
			well: {
				see: `One small red square, and the faintest red behind its row. The square is the only solid mark, so its shape says urgent as well, and the rest of the list can still be read.`,
				draw: () => <IssueSketch />,
			},
			badly: {
				see: `The words are red as well, and louder than everything around them. Its mark is the same as the next one’s, so without the color nothing says urgent.`,
				draw: () => <IssueSketch loud />,
			},
			except: `What is important is not always in danger. High priority is three black bars.`,
			kept: `Errors take the color of danger, and so does the danger variant of PushButton, for what cannot be undone. Red is not among the accents. Pink is as near as they go.`,
		},
		yellow: {
			why: [
				`A pest is a chore that is waiting for somebody: a date gone by, a shelf nearly bare. It is meant to annoy, and to go on annoying until it is done. If it is left another day, nothing terrible happens. If something would, it is not a pest but a danger, and it is red.`,
				`Red is kept for one thing, and yellow is not. It is among the accents, it is in the light of a lamp, and people simply like it. So a pest needs its words even more than a danger does. It also gives way: where the accent is yellow, a pest is orange.`,
			],
			well: {
				see: `The posters should have gone out two days ago, and will nag until they do. Nobody can use the lifts.`,
				draw: () => <RowSketch rows={[{ ...CHORE, pest: true }, BROKEN]} />,
			},
			badly: {
				see: `Late posters look as bad as broken lifts. Soon neither will be noticed.`,
				draw: () => <RowSketch rows={[{ ...CHORE, wrong: true }, BROKEN]} />,
			},
			kept: `A pest is halfway between our yellow and our orange. It moves to orange when the accent is yellow or the moon’s gold, and closer to yellow when the accent is orange.`,
		},
		tint: {
			why: [
				`A mark says that something is wrong. A tint says what. The color leaks out of the mark and fills the whole of the thing it is about, very faintly, so that the row can be found from its far end and followed across.`,
				`So ask two questions. What is it that has the danger or the pest? And has that thing a box of its own: a row, a card, a field? If it has, tint the box, and only that. If it has not, the color stays on the mark.`,
			],
			well: {
				see: `Each tint stops where its row does. The lifts are in danger, the posters are a pest, and the trains are fine.`,
				draw: () => (
					<RowSketch rows={[RUNNING, BROKEN, { ...CHORE, pest: true }]} />
				),
			},
			badly: {
				see: `The lifts are broken, and the whole list is tinted. Are the trains in danger too?`,
				draw: () => (
					<RowSketch spilt rows={[RUNNING, BROKEN, { ...CHORE, pest: true }]} />
				),
			},
			except: `The page itself is never tinted. Its color is the sky’s.`,
			kept: `Where a thing has both, danger wins. LedgerTable tints a row by the tone of its cells, and a TextBox or a FormRow that is wrong tints itself. Anything else can use --color-danger-faint and --color-pest-faint, which are as faint on every sky. By day they only shade what is under them, as ink does paper. At night they only light it, as a lamp does. So a chosen row still looks chosen.`,
		},
		night: {
			why: [
				`A room at night is lit by lamps: amber, olive, warm grey. A page with blue in it looks like a window onto the middle of the day.`,
				`Plain white has as much blue in it as any other color, so night has a white of its own.`,
			],
			well: {
				see: `A clear night. Even the brightest words are a little warm.`,
				draw: () => (
					<SkyPatch palette="clear-night">{boardWithButton()}</SkyPatch>
				),
			},
			badly: {
				see: `Just as dark, and as easy to read. But it is lit like a shop window.`,
				draw: () => <WrongGround fault="blue">{boardWithButton()}</WrongGround>,
			},
			kept: `The script that makes the palettes stops if a night has any blue in it. A blue accent is silver at night, and photographs lose their blue as well.`,
		},
		white: {
			why: [
				`Paper is lit by the room, but a screen is a lamp. A white page is a lamp pointed at whoever is reading, and nothing on it can be brighter than the page itself.`,
			],
			well: {
				see: `The brightest page there is: snow, by day. It is still not white.`,
				draw: () => <SkyPatch palette="snow-day">{board()}</SkyPatch>,
			},
			badly: {
				see: `White. Beside anything else on the desk, it glares.`,
				draw: () => <WrongGround fault="white">{board()}</WrongGround>,
			},
			except: `Real paper is white, and a report is printed on it.`,
			kept: `The script that makes the palettes stops at a page lighter than 0.93, where white is 1.`,
		},
		alone: {
			why: [
				`Many people cannot tell red from green, and nobody can on a screen in the sun. Color may repeat what a word or a shape has said. It may not be the only one to say it.`,
			],
			well: {
				see: `The squares help someone who can see them. The words tell everybody.`,
				draw: () => (
					<RowSketch
						rows={SERVICES.map((row, index) => ({
							...row,
							tail: index === 0 ? `working` : `out of order`,
						}))}
					/>
				),
			},
			badly: {
				see: `Two squares. Which is the good one, and what is wrong with the other?`,
				draw: () => <RowSketch rows={SERVICES} />,
			},
		},
		contrast: {
			why: [
				`Contrast is what lets words be read by older eyes, on a cheap screen, or with the sun on it. The numbers say how many times lighter one color is than the other. Black on white is 21 to 1.`,
				`Body text gets more than the rest because people spend the longest on it.`,
			],
			well: {
				see: `The second line is quieter than the first, and still easy to read.`,
				draw: () => (
					<>
						<TextBlock>Night mail, 23:15, platform 4</TextBlock>
						<TextBlock variant="subtle">Calls at every station</TextBlock>
					</>
				),
			},
			badly: {
				see: `The second line looks refined, and goes unread.`,
				draw: () => (
					<>
						<TextBlock>Night mail, 23:15, platform 4</TextBlock>
						<WrongText fault="faint">Calls at every station</WrongText>
					</>
				),
			},
			except: `The words on something that is off are fainter.`,
			kept: `The script that makes the palettes measures every pair, in all twenty skies, and stops if one falls short.`,
		},
		photographs: {
			why: [
				`A photograph brings the light of the place where it was taken. On a page at night, one from a bright evening is a hole in the wall. So it is cast in the light of the page. It keeps more color than a flat color would, so that food and faces stay cheerful.`,
			],
			well: {
				see: `A clear night. The violet has gone from the sky over the hills, as blue has from the page.`,
				draw: () => (
					<SkyPatch palette="clear-night">
						<PhotoPlate cast />
						<TextBlock>Hills above Quayside</TextBlock>
					</SkyPatch>
				),
			},
			badly: {
				see: `The same photograph, as it was taken. There is violet in it, on a page with no blue.`,
				draw: () => (
					<SkyPatch palette="clear-night">
						<PhotoPlate cast={false} />
						<TextBlock>Hills above Quayside</TextBlock>
					</SkyPatch>
				),
			},
			except: `A photograph that somebody has to judge, as a printer or a doctor would, is shown as it was taken.`,
			kept: `SkyPicture does it, and so do tiles and portraits. A picture from another site has to allow it, or it is shown as it was taken.`,
		},
		choice: {
			why: [
				`People look at the accent all day, and it is the one thing on the page that is there to be liked. A company’s color is for its shopfront.`,
				`With nothing chosen, the accent is the moon’s: grey, blue, gold or pink, by its phase.`,
			],
			well: {
				see: `Each is shown as it will look in the light that is on the page now. Pick one, and this book has it too.`,
				draw: () => <AccentPicker />,
			},
			badly: {
				see: `The application has chosen, and says why. It is not a reason to anyone but the company.`,
				draw: () => (
					<>
						<TextBlock variant="title-2">accent color</TextBlock>
						<TextBlock>Pink, to go with our logo.</TextBlock>
					</>
				),
			},
			kept: `AccentPicker offers them all, and remembers the choice.`,
		},
	},
}
