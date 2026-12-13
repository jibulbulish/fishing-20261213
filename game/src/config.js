// SPDX-License-Identifier: MIT
// Lanternmere tuning: the lake, its three spots, eight species, baits and gear.
// Every number the rules use lives here so world.js reads as rules, not constants.

export const FIELD = { width: 1280, height: 720, waterY: 300, dockX: 238 };
export const STEP = 1 / 60;
export const DAY_SECONDS = 300; // one dawn-to-dusk day of fishing

// Spots change depth, which species gather, and how the light falls.
export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', depth: 0.55, tint: '#2e7d6b',
    blurb: 'Warm shallows. Small fish, quick bites, easy money.' },
  { id: 'pier', name: 'Lantern Pier', key: '2', depth: 0.8, tint: '#256b8a',
    blurb: 'The old pier lamps draw carp and trout at dusk.' },
  { id: 'hollow', name: 'The Deep Hollow', key: '3', depth: 1.0, tint: '#173f6e',
    blurb: 'Cold and dark. Pike, eels — and something older.' },
];

// depth: 0 surface .. 1 lake bed. hours: [from,to] in day fraction when it feeds.
// bait: favourite bait id. fight: stamina / run strength. value: coins per kg.
export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', depth: 0.18, hours: [0.05, 0.75], bait: 'crumb',
    spots: ['reeds', 'pier'], kg: [0.08, 0.3], value: 26, fight: 0.25, rarity: 0.30,
    body: '#f59e4c', belly: '#ffe3b3', fin: '#d96f2e', pattern: 'stripe', len: 44,
    note: 'A spark with fins. Fries up sweet.' },
  { id: 'perch', name: 'Reed Perch', depth: 0.38, hours: [0.1, 0.85], bait: 'worm',
    spots: ['reeds', 'pier'], kg: [0.3, 1.1], value: 34, fight: 0.45, rarity: 0.24,
    body: '#7fae4c', belly: '#e8f0c8', fin: '#e08a3c', pattern: 'bars', len: 72,
    note: 'Bold bars, bolder appetite.' },
  { id: 'goby', name: 'Moon Goby', depth: 0.82, hours: [0.55, 1.0], bait: 'crumb',
    spots: ['pier', 'hollow'], kg: [0.2, 0.7], value: 58, fight: 0.4, rarity: 0.13,
    body: '#9db8d9', belly: '#eef4ff', fin: '#6f8fc4', pattern: 'spots', len: 58,
    note: 'Only rises when the lamps come on.' },
  { id: 'carp', name: 'Lantern Carp', depth: 0.55, hours: [0.3, 1.0], bait: 'corn',
    spots: ['pier', 'reeds'], kg: [1.2, 4.6], value: 44, fight: 0.75, rarity: 0.15,
    body: '#d98a3d', belly: '#f7d9a8', fin: '#b85f24', pattern: 'scales', len: 118,
    note: 'Gold as lamplight on still water.' },
  { id: 'trout', name: 'Velvet Trout', depth: 0.3, hours: [0.0, 0.45], bait: 'fly',
    spots: ['pier', 'hollow'], kg: [0.6, 2.4], value: 72, fight: 0.85, rarity: 0.10,
    body: '#5f8f7b', belly: '#f2e3c9', fin: '#c96f5a', pattern: 'speckle', len: 96,
    note: 'Dawn fish. Leaps when hooked.' },
  { id: 'pike', name: 'Bramble Pike', depth: 0.45, hours: [0.2, 0.9], bait: 'spinner',
    spots: ['hollow', 'reeds'], kg: [1.8, 6.5], value: 66, fight: 1.1, rarity: 0.06,
    body: '#4d6b3a', belly: '#dfe6bd', fin: '#7d9448', pattern: 'mottle', len: 150,
    note: 'A green ambush with teeth.' },
  { id: 'eel', name: 'Glass Eel', depth: 0.92, hours: [0.7, 1.0], bait: 'worm',
    spots: ['hollow'], kg: [0.5, 1.9], value: 120, fight: 0.95, rarity: 0.04,
    body: '#bfe6e2', belly: '#ffffff', fin: '#7fc4bd', pattern: 'glass', len: 132,
    note: 'See-through, except for its heart.' },
  { id: 'king', name: 'Old King of the Hollow', depth: 0.75, hours: [0.78, 1.0], bait: 'spinner',
    spots: ['hollow'], kg: [9, 16], value: 90, fight: 1.7, rarity: 0.012,
    body: '#6b5a8f', belly: '#d9cdea', fin: '#463a66', pattern: 'crown', len: 210,
    note: 'The lake keeps one king. Tonight, maybe yours.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', cost: 0, blurb: 'Honest. Perch and eels approve.' },
  { id: 'crumb', name: 'Honey Crumb', cost: 18, blurb: 'Minnows and gobies cannot resist.' },
  { id: 'corn', name: 'Sweet Corn', cost: 30, blurb: 'Carp food, plain and simple.' },
  { id: 'fly', name: 'Dusk Fly', cost: 55, blurb: 'A dry fly for dawn trout.' },
  { id: 'spinner', name: 'Brass Spinner', cost: 90, blurb: 'Flash and thump. Pike country.' },
];

// Gear tiers: cast reach, reel speed, line strength. Bought in the shop with coins.
export const RODS = [
  { name: 'Willow Switch', cost: 0, reach: 0.72, reel: 1.0, line: 1.0 },
  { name: 'Split-Cane Rod', cost: 120, reach: 0.88, reel: 1.25, line: 1.3 },
  { name: 'Lanternmere Long Rod', cost: 340, reach: 1.05, reel: 1.55, line: 1.7 },
];
export const LINES = [
  { name: 'Twine', cost: 0, strength: 1.0 },
  { name: 'Braided Silk', cost: 80, strength: 1.45 },
  { name: 'Moonwire', cost: 240, strength: 2.1 },
];

export const FONT = 'Georgia, "Times New Roman", serif';
export const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const INK = '#f4ecd9';
export const PANEL = 'rgba(10, 24, 38, 0.82)';
export const GOLD = '#f2c94c';
