// Moonlit Tide — the archipelago's data: 22 original species, five fishing
// spots, four lures, gear upgrades, weather and harbour orders. Everything
// here is invented for this game; the engine reads these tables and the art
// module draws each fish from its shape and colours, so a species looks like
// itself in the water, on the catch card and in the codex.

export const RARITIES = [
  { name: 'Common', color: '#9fd8c9', weight: 100 },
  { name: 'Uncommon', color: '#7ec8f7', weight: 38 },
  { name: 'Rare', color: '#c39bf5', weight: 11 },
  { name: 'Epic', color: '#ffb35c', weight: 3.1 },
  { name: 'Legendary', color: '#ffe066', weight: 0.65 },
];

export const DEPTHS = [
  { name: 'Shallows', hint: 'just under the lantern light' },
  { name: 'Mid-water', hint: 'where the kelp shadows drift' },
  { name: 'The Deep', hint: 'cold, dark and patient' },
];

// pattern: how the fish fights — steady, surger, dasher, diver, stubborn.
export const SPECIES = [
  { id: 'sardine', name: 'Lantern Sardine', rarity: 0, spots: [0, 1, 2], depth: 0, lure: 'moth', cm: [9, 16], value: 4, power: 0.35, stamina: 0.5, pattern: 'steady', shape: 'slim', colors: ['#b8d8e8', '#eef7fa', '#6fa8c8'], blurb: 'Gathers under boat lanterns in silver ribbons.' },
  { id: 'perch', name: 'Cove Perch', rarity: 0, spots: [0, 1], depth: 0, lure: 'moth', cm: [14, 26], value: 7, power: 0.5, stamina: 0.7, pattern: 'steady', shape: 'round', colors: ['#7fb069', '#e8f0c8', '#4a7c59'], blurb: 'Striped, curious, and first to any splash.' },
  { id: 'mullet', name: 'Moon Mullet', rarity: 0, spots: [0, 2, 3], depth: 0, lure: 'shrimp', cm: [18, 34], value: 9, power: 0.65, stamina: 0.9, pattern: 'dasher', shape: 'slim', colors: ['#a8c8d8', '#f2f6f0', '#5f8a9e'], blurb: 'Leaps at its own reflection on calm nights.' },
  { id: 'crabfish', name: 'Kelp Goby', rarity: 0, spots: [1], depth: 1, lure: 'shrimp', cm: [10, 19], value: 8, power: 0.45, stamina: 0.8, pattern: 'stubborn', shape: 'round', colors: ['#5a8a5f', '#cfe0b0', '#33543a'], blurb: 'Lives in a kelp doorway and defends the rent.' },
  { id: 'bream', name: 'Tidepool Bream', rarity: 0, spots: [0, 1, 2], depth: 1, lure: 'shrimp', cm: [16, 30], value: 11, power: 0.7, stamina: 1.0, pattern: 'steady', shape: 'flat', colors: ['#d8b86a', '#f7ecd0', '#a87f35'], blurb: 'A brass coin of a fish, worth about the same.' },
  { id: 'squidlet', name: 'Ink Squidlet', rarity: 1, spots: [1, 2, 4], depth: 1, lure: 'jig', cm: [15, 28], value: 16, power: 0.8, stamina: 0.9, pattern: 'dasher', shape: 'squid', colors: ['#8a6fc9', '#e3d8ff', '#4c3480'], blurb: 'Writes its name in ink when startled. Nobody can read it.' },
  { id: 'snapper', name: 'Ember Snapper', rarity: 1, spots: [2, 3], depth: 1, lure: 'shrimp', cm: [24, 44], value: 22, power: 1.0, stamina: 1.2, pattern: 'surger', shape: 'round', colors: ['#e0704f', '#ffd9b0', '#9e3d24'], blurb: 'Warm as the reef vents it haunts.' },
  { id: 'mackerel', name: 'Storm Mackerel', rarity: 1, spots: [2, 3, 4], depth: 0, lure: 'jig', cm: [26, 48], value: 24, power: 1.05, stamina: 1.1, pattern: 'dasher', shape: 'slim', colors: ['#4f7fa8', '#d8ecf7', '#274b66'], blurb: 'Runs ahead of weather, towing the rain behind it.' },
  { id: 'jelly', name: 'Bell Jelly', rarity: 1, spots: [0, 4], depth: 0, lure: 'moth', cm: [12, 30], value: 18, power: 0.4, stamina: 0.6, pattern: 'steady', shape: 'jelly', colors: ['#f2a8c8', '#ffe3f0', '#c95f92'], blurb: 'Rings softly when the tide turns. Handle gently.' },
  { id: 'catfish', name: 'Harbour Catfish', rarity: 1, spots: [0, 1], depth: 2, lure: 'shrimp', cm: [30, 58], value: 28, power: 1.1, stamina: 1.5, pattern: 'stubborn', shape: 'long', colors: ['#6b7f8a', '#cfd8ce', '#3c4a52'], blurb: 'Knows every dock post by taste.' },
  { id: 'pike', name: 'Glass Pike', rarity: 2, spots: [1, 3], depth: 1, lure: 'jig', cm: [38, 70], value: 45, power: 1.35, stamina: 1.3, pattern: 'dasher', shape: 'long', colors: ['#a8e0d8', '#f0fffa', '#4f9e92'], blurb: 'Transparent but for its teeth and its temper.' },
  { id: 'grouper', name: 'Reef Grouper', rarity: 2, spots: [3], depth: 2, lure: 'shrimp', cm: [42, 80], value: 58, power: 1.5, stamina: 1.9, pattern: 'stubborn', shape: 'round', colors: ['#8a5a3c', '#e8cfa8', '#54341e'], blurb: 'A boulder that decided to be a fish.' },
  { id: 'eel', name: 'Silver Eel', rarity: 2, spots: [1, 4], depth: 2, lure: 'jig', cm: [45, 95], value: 52, power: 1.25, stamina: 1.6, pattern: 'diver', shape: 'eel', colors: ['#c8d4dc', '#f4f8fa', '#7a8f9e'], blurb: 'Ties itself in knots to think, then unties to flee.' },
  { id: 'ray', name: 'Dusk Ray', rarity: 2, spots: [2, 4], depth: 2, lure: 'shrimp', cm: [50, 110], value: 64, power: 1.45, stamina: 1.8, pattern: 'diver', shape: 'ray', colors: ['#5a6fa8', '#c8d4f2', '#33406e'], blurb: 'A slow kite flown by the seabed.' },
  { id: 'tuna', name: 'Bluefin Comet', rarity: 2, spots: [3, 4], depth: 0, lure: 'jig', cm: [55, 105], value: 72, power: 1.6, stamina: 1.7, pattern: 'surger', shape: 'slim', colors: ['#2f5f9e', '#cfe6f7', '#173a63'], blurb: 'Leaves a wake like a signature.' },
  { id: 'koi', name: 'Paper Koi', rarity: 3, spots: [0], depth: 0, lure: 'moth', cm: [28, 52], value: 120, power: 1.2, stamina: 1.4, pattern: 'dasher', shape: 'round', colors: ['#f7f2e8', '#ffffff', '#e0704f'], blurb: 'Folded from a love letter the sea refused to deliver.' },
  { id: 'angler', name: 'Lantern Angler', rarity: 3, spots: [4], depth: 2, lure: 'glow', cm: [35, 68], value: 135, power: 1.55, stamina: 1.8, pattern: 'diver', shape: 'round', colors: ['#3c3a5e', '#8a86b8', '#1e1c38'], blurb: 'Carries its own lantern, and opinions about yours.' },
  { id: 'sword', name: 'Moon Swordfish', rarity: 3, spots: [3, 4], depth: 1, lure: 'jig', cm: [90, 170], value: 160, power: 1.9, stamina: 2.1, pattern: 'surger', shape: 'long', colors: ['#7a8fc9', '#e3eaff', '#42548c'], blurb: 'Fences with the moon glitter and usually wins.' },
  { id: 'turtle', name: 'Old Chart Turtle', rarity: 3, spots: [1, 2], depth: 1, lure: 'shrimp', cm: [45, 85], value: 110, power: 1.3, stamina: 2.4, pattern: 'stubborn', shape: 'turtle', colors: ['#5f8a6a', '#d8e8c8', '#33543c'], blurb: 'Its shell is a map of islands that sank politely.' },
  { id: 'leviathan', name: 'Tide Leviathan', rarity: 4, spots: [4], depth: 2, lure: 'glow', cm: [160, 260], value: 420, power: 2.4, stamina: 3.2, pattern: 'surger', shape: 'long', colors: ['#2a6a7a', '#b8e8e0', '#123c46'], blurb: 'The trench breathes out, and this is the breath.' },
  { id: 'phoenix', name: 'Ember Phoenixfish', rarity: 4, spots: [3], depth: 0, lure: 'glow', cm: [60, 110], value: 380, power: 2.1, stamina: 2.5, pattern: 'dasher', shape: 'flat', colors: ['#f28a3c', '#ffe3b0', '#b84a1e'], blurb: 'Surfaces only where the reef glows; burns no one.' },
  { id: 'queen', name: 'Queen of the Seventh Night', rarity: 4, spots: [0, 1, 2, 3, 4], depth: 1, lure: 'glow', cm: [70, 130], value: 500, power: 2.2, stamina: 2.8, pattern: 'diver', shape: 'flat', colors: ['#f2d06b', '#fff6d8', '#b8862a'], blurb: 'She inspects every lantern boat once. Be ready.' },
];

export const SPOTS = [
  { id: 'cove', name: 'Lantern Cove', unlock: 0, unlockText: 'home water', sky: ['#16264a', '#2c4a7a'], hill: '#1c3358', water: ['#1d4e6e', '#0a2438'], note: 'Sheltered, friendly, full of sardines.' },
  { id: 'kelp', name: 'Kelp Shallows', unlock: 4, unlockText: 'catch 4 fish', sky: ['#12303c', '#245a5e'], hill: '#163c3a', water: ['#175e5a', '#082a30'], note: 'Green halls; gobies guard the doors.' },
  { id: 'gull', name: 'Gull Rocks', unlock: 10, unlockText: 'catch 10 fish', sky: ['#1c2a52', '#3c5a8a'], hill: '#24365e', water: ['#20507e', '#0a2a48'], note: 'White birds, brass bream, quick mackerel.' },
  { id: 'ember', name: 'Ember Reef', unlock: 18, unlockText: 'catch 18 fish', sky: ['#2c1e44', '#5e3a5e'], hill: '#38224a', water: ['#3a3a6e', '#141038'], note: 'Warm vents glow through the swell.' },
  { id: 'trench', name: 'Lantern Trench', unlock: 28, unlockText: 'catch 28 fish', sky: ['#0a1430', '#1c2c52'], hill: '#101e3c', water: ['#123a5e', '#050f22'], note: 'Deep water. Bring a strong line.' },
];

export const LURES = [
  { id: 'moth', name: 'Moon Moth', key: '1', cost: 0, bite: 1.0, rare: 0.8, window: 0.15, note: 'Soft wings; shallow fish rise to it.' },
  { id: 'shrimp', name: 'Brine Shrimp', key: '2', cost: 40, bite: 1.15, rare: 1.0, window: 0.1, note: 'The harbour standard. Everything sniffs it.' },
  { id: 'jig', name: 'Silver Jig', key: '3', cost: 110, bite: 0.95, rare: 1.35, window: 0.05, note: 'Flashes like a fleeing baitfish; predators chase.' },
  { id: 'glow', name: 'Glow Pearl', key: '4', cost: 240, bite: 0.85, rare: 1.9, window: 0.2, note: 'A pearl that remembers daylight.' },
];

export const UPGRADES = [
  { id: 'rod', name: 'Rod', tiers: ['Bamboo Rod', 'Cedar Rod', 'Whalebone Rod', 'Moonwood Rod'], costs: [70, 160, 340], note: 'Reels faster, tires fish sooner.' },
  { id: 'line', name: 'Line', tiers: ['Twine Line', 'Braided Line', 'Silksteel Line', 'Starlight Line'], costs: [60, 150, 320], note: 'Widens the safe tension band.' },
  { id: 'lantern', name: 'Lantern', tiers: ['Oil Lantern', 'Bright Lantern', 'Twin Lanterns', 'Harbour Beacon'], costs: [55, 140, 300], note: 'Draws bites sooner, rares more often.' },
  { id: 'boat', name: 'Boat', tiers: ['Rowboat', 'Sailed Skiff', 'Lantern Sloop', 'Tide Runner'], costs: [80, 180, 380], note: 'Bigger hold; sailing costs less night.' },
];

export const WEATHERS = [
  { id: 'calm', name: 'Calm', bite: 1.0, rare: 1.0, sway: 0.0, note: 'Glass water. The moon doubles itself.' },
  { id: 'breeze', name: 'Breeze', bite: 1.1, rare: 1.05, sway: 0.35, note: 'A kind wind ruffles the lantern light.' },
  { id: 'rain', name: 'Silver Rain', bite: 1.3, rare: 1.1, sway: 0.5, note: 'Rain rings the surface; fish feed boldly.' },
  { id: 'fog', name: 'Fog', bite: 0.85, rare: 1.45, sway: 0.2, note: 'The world shrinks to your lantern. Rares drift close.' },
  { id: 'storm', name: 'Storm Edge', bite: 1.2, rare: 1.3, sway: 1.0, note: 'Big water, big fish, hard fights.' },
];

export const TIDES = [
  { name: 'Low tide', depthBonus: 0 },
  { name: 'Rising tide', depthBonus: 1 },
  { name: 'High tide', depthBonus: 0 },
  { name: 'Falling tide', depthBonus: 2 },
];

export const MOONS = ['New crescent', 'Waxing crescent', 'Half moon', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter'];

export const ORDER_GIVERS = ['Mara the cook', 'Old Fen, net-mender', 'The lighthouse keeper', 'Sister Wren', 'Captain Ilse', 'The night market'];

export const NIGHT_SECONDS = 150;
export const TOTAL_NIGHTS = 7;
