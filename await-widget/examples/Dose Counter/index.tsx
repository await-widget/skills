import {
	Button,
	Circle,
	FullButton,
	HStack,
	Image,
	Modifier,
	ZStack,
} from 'await';

// @panel {type:'menu',items:['Week','Day'],title:'Reset cycle',title_zh:'重置周期'}
const resetCycle = 'Week';

const rows = 2;
const columns = 7;
const horizontalPadding = 16;
const verticalPadding = 4;
const ribHeight = 6;

const tileSize = 32; // Points per foil repeat.

const pockets = [
	'filled-01',
	'filled-08',
	'filled-05',
	'filled-01',
	'filled-02',
	'filled-03',
	'filled-04',
	'filled-07',
	'filled-09',
	'filled-05',
	'filled-06',
	'filled-07',
	'filled-08',
	'filled-09',
	'filled-01',
	'filled-08',
	'filled-05',
	'filled-01',
	'filled-02',
	'filled-03',
	'filled-04',
].map((face, slot) => {
	const row = Math.floor(slot / columns) + 1;
	const column = slot % columns + 1;
	return {
		id: `r${row}c${column}`, row, column, face, slot,
	};
});
// Pocket.tear stores a one-based index. Append new states to preserve existing presses.
const torn = [
	'empty-01',
	'empty-02',
	'empty-03',
	'empty-04',
	'empty-05',
	'empty-06',
	'empty-07',
	'empty-08',
	'empty-09',
	'empty-10',
	'empty-11',
	'empty-12',
	'empty-13',
	'empty-14',
	'empty-15',
	'empty-16',
];
const sounds = ['1', '2', '3'];

type Pocket = {week: number; tear: number};
type Board = {week: number; tears: number[]};
type ResetRule = {cycle: string; startDay: number; boardId: number};

function periodStart(date: Date, cycle: string, periodsAhead = 0): Date {
	const daily = cycle === 'Day';
	const offset = daily ? 0 : (date.getDay() + 6) % 7;
	return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset + periodsAhead * (daily ? 1 : 7));
}

function dayId(start: Date): number {
	return start.getFullYear() * 10_000 + (start.getMonth() + 1) * 100 + start.getDate();
}

function boardIdAt(date: Date, rule?: ResetRule): number {
	// Previous versions stored the Monday's date as the board ID in each pocket.
	const startDay = dayId(periodStart(date, rule?.cycle ?? 'Week'));
	return rule?.startDay === startDay ? rule.boardId : startDay;
}

function currentRule(now: Date): ResetRule {
	const saved = AwaitStore.get<ResetRule>('reset-rule');
	if (saved?.cycle === resetCycle) {
		return saved;
	}

	// Carry the current board into the newly selected cycle until its next boundary.
	const rule = {cycle: resetCycle, startDay: dayId(periodStart(now, resetCycle)), boardId: boardIdAt(now, saved)};
	AwaitStore.set('reset-rule', rule);
	return rule;
}

// @panel {title:'Reset',title_zh:'重置'}
function reset() {
	const now = new Date();
	// Manual boards have distinct IDs so queued taps from the previous board expire too.
	AwaitStore.set('reset-rule', {cycle: resetCycle, startDay: dayId(periodStart(now, resetCycle)), boardId: -now.getTime()});
}

function tearFor({id, slot}: typeof pockets[number], week: number): number {
	const saved = AwaitStore.get<Pocket>(`pocket-${id}`) ?? AwaitStore.get<Pocket>(`pocket-${slot}`);
	return saved?.week === week ? saved.tear : 0;
}

function boardTears(week: number) {
	const stored = pockets.map(pocket => tearFor(pocket, week));
	const deck = Array.from({length: torn.length}, (_, i) => i + 1);
	// A board-seeded shuffle gives overlapping taps the same deal, even before either write is visible.
	const modulus = 2_147_483_647;
	let seed = ((Math.abs(week) % (modulus - 1) + 1) * 48_271) % modulus;
	for (let end = deck.length - 1; end > 0; end--) {
		seed = (seed * 48_271) % modulus;
		const pick = Math.floor(seed / modulus * (end + 1));
		const last = deck[end];
		deck[end] = deck[pick];
		deck[pick] = last;
	}

	// Keep existing distinct tears, then use each remaining image before repeating any.
	const retained = stored.map(tear => {
		const index = deck.indexOf(tear);
		if (index === -1) {
			return 0;
		}

		deck.splice(index, 1);
		return tear;
	});
	let next = 0;
	const assigned = retained.map(tear => tear || deck[next++] || (next - deck.length - 1) % torn.length + 1);
	return {stored, assigned};
}

function press(id: string | number, displayedBoard: number) {
	// Older widget timelines still send zero-based slot numbers.
	const pocket = typeof id === 'number' ? pockets[id] : pockets.find(pocket => pocket.id === id);
	const now = new Date();
	const week = boardIdAt(now, currentRule(now));
	if (!pocket || displayedBoard !== week) {
		return;
	}

	const {stored, assigned} = boardTears(week);
	if (stored[pocket.slot] > 0) {
		AwaitStore.set(`pocket-${pocket.id}`, {week, tear: 0});
		return;
	}

	AwaitStore.set(`pocket-${pocket.id}`, {week, tear: assigned[pocket.slot]});
	const sound = sounds[Math.floor(Math.random() * sounds.length)];
	AwaitAudio.playAudio(`sounds/${sound}.wav`);
}

function boardEntry(date: Date, rule: ResetRule) {
	const week = boardIdAt(date, rule);
	const {stored, assigned} = boardTears(week);
	return {date, week, tears: stored.map((tear, slot) => tear ? assigned[slot] : 0)};
}

function widgetTimeline(): Timeline<Board> {
	const now = new Date();
	const rule = currentRule(now);
	const next = periodStart(now, rule.cycle, 1);
	return {entries: [boardEntry(now, rule), boardEntry(next, rule)], update: next};
}

const buttonStyle: CustomButtonStyle = {
	press: <Modifier brightness={-0.2} animation={{type: 'spring', duration: 0.2}}/>,
	normal: <Modifier brightness={0} animation={{type: 'spring', duration: 0.2}}/>,
};

function widget({size, week, tears}: WidgetEntry<Board>) {
	const {width, height} = size;
	const pitch = width * 560.62 / 4320;
	const diameter = Math.max(1, Math.min(42, Math.floor(pitch)));
	const columnPitch = Math.max(0, width - 2 * horizontalPadding - diameter) / (columns - 1);
	const openingDiameter = Math.max(0, diameter - 2);
	// Inset each rib end by three eighths of a pocket diameter.
	const ribInset = Math.round(diameter * 3 / 8);
	const ribWidth = Math.round((columns - 1) * columnPitch) + diameter - 2 * ribInset;
	// Fit both caps within short ribs and stretch only the middle of the 1160 × 24 image.
	const ribCap = Math.min(ribHeight, ribWidth) / 2;
	const ribImageWidth = (2 * ribCap) * 1160 / 24;
	const ribMiddle = Math.max(0, ribWidth - 2 * ribCap);
	const stretchedMiddle = ribMiddle * ribImageWidth / (ribImageWidth - 2 * ribCap);
	const tilePixels = Math.max(1, Math.round(tileSize * AwaitUI.displayScale));
	// Snap the top-left corner of the visible circle, including on odd-width widgets.
	const left = (width - diameter) / 2;
	const top = (height - diameter) / 2;
	const rowHeight = (height - 2 * verticalPadding - ribHeight) / rows;
	const rowPitch = rowHeight + ribHeight;
	const cells = pockets.slice(0, rows * columns).map(({id, row, column, face, slot}) => ({
		id, face, tear: tears[slot],
		offset: {
			x: Math.round(left + (column - (columns + 1) / 2) * columnPitch) - left,
			y: Math.round(top + (row - (rows + 1) / 2) * rowPitch) - top,
		},
	}));
	// Leave 1 pt of foil under the rim of every pocket.
	const openings = (
		<ZStack frame={size}>
			{cells.map(({id, offset}) => <Circle sides={openingDiameter} offset={offset}/>)}
		</ZStack>
	);
	return (
		<ZStack>
			<Image url='images/foil-tile.png' resizable='tile' maxPixel={tilePixels} frame={size} reverseMask={openings}/>
			<HStack spacing={0}>
				<Image url='images/rib.png' resizable frame={{width: ribImageWidth, height: ribHeight}}
					frame_={{width: ribCap, height: ribHeight, alignment: 'leading'}} clipped/>
				<Image url='images/rib.png' resizable frame={{width: stretchedMiddle, height: ribHeight}}
					frame_={{width: ribMiddle, height: ribHeight}} clipped/>
				<Image url='images/rib.png' resizable frame={{width: ribImageWidth, height: ribHeight}}
					frame_={{width: ribCap, height: ribHeight, alignment: 'trailing'}} clipped/>
			</HStack>
			<FullButton/>
			{cells.map(({id, face, tear, offset}) => {
				const image = tear ? torn[tear - 1] : face;
				return <Button audio intent={app.press(id, week)} buttonStyle={buttonStyle} offset={offset}>
					<Image url={`images/${image}.png`} resizable sides={diameter}
						frame={{width: Math.round(pitch), height: 44}}/>
				</Button>;
			})}
		</ZStack>
	);
}

const app = Await.define({
	widget, widgetTimeline, widgetFamilies: ['medium'], widgetIntents: {press, reset},
});
