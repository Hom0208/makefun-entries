// The living vale: the lantern-keeper you play, the villagers who send you
// across it, Bramble the pony you can ride, and the thornslimes that come
// out when the light goes.
export const player = {
  x: 430, y: 1360, vx: 0, vy: 0, dir: 1, walk: 0, hp: 100, stamina: 100,
  shards: 0, coins: 0, riding: false, swing: 0, hurt: 0, name: 'Wren',
};

export const pony = { x: 560, y: 1440, dir: -1, graze: 0, name: 'Bramble' };

export const VILLAGERS = [
  { name: 'Elder Marigold', x: 455, y: 1245, colour: '#c94f6d', home: 'emberwick',
    lines: ['Wren! The vale lanterns went dark at dusk, every one.',
            'Follow the golden route east. Relight all six lanterns.',
            'Take Bramble — press E beside her to ride. She knows the road.'] },
  { name: 'Baker Tomas', x: 385, y: 1335, colour: '#e0a458', home: 'emberwick',
    lines: ['Star shards fell all over the vale last night — twelve of them.',
            'A lantern drinks two shards to burn again. Gather as you go!'] },
  { name: 'Miller Ana', x: 1045, y: 815, colour: '#7fb069', home: 'windmill',
    lines: ['My windmill sails turn, but the lantern is cold as stone.',
            'Thornslimes nest by the river. Your sword (Space) keeps them honest.'] },
  { name: 'Ferryman Cole', x: 2385, y: 1035, colour: '#4d96ff', home: 'bridge',
    lines: ['Stonebridge held, thank the river. The spire road is steep, mind.',
            'Ride, and the hills feel half as tall.'] },
  { name: 'Keeper Sable', x: 2585, y: 700, colour: '#9b5de5', home: 'spire',
    lines: ['The Crystal Spire sings when its lantern burns. I miss the song.',
            'The harbor folk will point you up to Sunspire after this.'] },
  { name: 'Harbor Master June', x: 2890, y: 1515, colour: '#00b4a2', home: 'harbor',
    lines: ['Ships feel for our light in the dark, Wren. Hurry it back.',
            'Sunspire is the last and tallest. Dawn will meet you there.'] },
];

// Thornslimes: slow, spiky, and fond of lantern-keepers. They wander near
// the river and the eastern hills, and chase anything warm that comes close.
export function makeSlimes() {
  const spots = [[1620, 980], [1880, 1340], [2260, 860], [2480, 1240], [2760, 940],
                 [2960, 1180], [1320, 640], [860, 1020], [3060, 700], [2020, 640]];
  return spots.map(([x, y], i) => ({
    x, y, hp: 3, phase: i * 1.7, vx: 0, vy: 0, flash: 0, alive: true,
  }));
}

// The quest chain: one lantern at a time, in route order, each costing
// two star shards. The tracker and the golden route always point onward.
export const QUESTS = [
  { landmark: 'emberwick', title: 'The First Lantern', text: 'Relight the Emberwick lantern. (needs 2 star shards)' },
  { landmark: 'windmill', title: 'Wheat and Wind', text: 'Cross the meadows to the Old Barley Windmill and relight its lantern.' },
  { landmark: 'bridge', title: 'Over the River', text: 'Follow the route to Stonebridge and relight the bridge lantern.' },
  { landmark: 'spire', title: 'The Singing Spire', text: 'Climb to the Crystal Spire. Its lantern makes the crystal sing.' },
  { landmark: 'harbor', title: 'Ships in the Dark', text: 'Ride south to Lantern Harbor and bring its light back.' },
  { landmark: 'sunspire', title: 'Dawn at Sunspire', text: 'The last lantern, atop the Sunspire Lighthouse. End the long dusk.' },
];
