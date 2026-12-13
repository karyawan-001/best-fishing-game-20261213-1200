// species.js — the catalog: every fish that swims past the jetty,
// the three spots you can cast from, and the gear the shop sells.
// A species knows where it lives, when it feeds, how hard it fights
// and what the market pays per kilo; the art module reads the same
// rows to draw it, so a fish always looks like itself.

export const RARITY = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#b8c4ce', '#7fd08c', '#5fb8e8', '#c792ea', '#ffd166'];

// spots: 0 jetty shallows, 1 mangrove shade, 2 deep channel.
// phases: 0 golden hour, 1 dusk, 2 lantern night.
// shape: body plan the art module draws ('sleek', 'deep', 'long',
// 'round', 'flat', 'horse'). fight: 0..1 surge strength.
export const SPECIES = [
  { id: 'sardine',  name: 'Silver Sardine',    rarity: 0, kg: [0.05, 0.3],  price: 6,   spots: [0, 1],    phases: [0, 1],    shape: 'sleek', fight: 0.10, body: '#c9d6df', belly: '#eef4f7', fin: '#8fa9ba', stripe: '#7e97a8' },
  { id: 'perch',    name: 'Mangrove Perch',    rarity: 0, kg: [0.2, 0.9],   price: 9,   spots: [0, 1],    phases: [0, 1, 2], shape: 'deep',  fight: 0.22, body: '#a8b06a', belly: '#e6e3b8', fin: '#77813f', stripe: '#5d6830' },
  { id: 'catfish',  name: 'Glass Catfish',     rarity: 1, kg: [0.3, 1.4],   price: 14,  spots: [1],       phases: [1, 2],    shape: 'long',  fight: 0.30, body: '#b9cdd6', belly: '#e8f1f4', fin: '#93aebc', stripe: '#d7e6ec' },
  { id: 'snapper',  name: 'Coral Snapper',     rarity: 1, kg: [0.5, 2.2],   price: 18,  spots: [0, 2],    phases: [0, 1],    shape: 'deep',  fight: 0.38, body: '#e2725b', belly: '#f6c9a8', fin: '#b34a38', stripe: '#f2a65a' },
  { id: 'mackerel', name: 'Golden Mackerel',   rarity: 1, kg: [0.4, 1.8],   price: 20,  spots: [0, 2],    phases: [0],       shape: 'sleek', fight: 0.45, body: '#d9a441', belly: '#f7e3ae', fin: '#a8742a', stripe: '#7c5a1e' },
  { id: 'puffer',   name: 'Pearl Puffer',      rarity: 2, kg: [0.3, 1.1],   price: 34,  spots: [1, 2],    phases: [1, 2],    shape: 'round', fight: 0.28, body: '#e8dcc0', belly: '#faf3e0', fin: '#c9b384', stripe: '#a68d5f' },
  { id: 'seahorse', name: 'Kelp Seahorse',     rarity: 2, kg: [0.02, 0.08], price: 900, spots: [1],       phases: [0, 1],    shape: 'horse', fight: 0.05, body: '#7fb069', belly: '#cfe3b8', fin: '#588157', stripe: '#3a5a40' },
  { id: 'trevally', name: 'Moonfin Trevally',  rarity: 2, kg: [1.2, 4.5],   price: 30,  spots: [2],       phases: [1, 2],    shape: 'deep',  fight: 0.62, body: '#7d9bb3', belly: '#d9e6ee', fin: '#4f7089', stripe: '#e8f0f5' },
  { id: 'barracuda',name: 'Duskmouth Barracuda', rarity: 3, kg: [2.0, 7.0], price: 44,  spots: [2],       phases: [1],       shape: 'long',  fight: 0.78, body: '#7d9c90', belly: '#dcebe2', fin: '#4c6a5f', stripe: '#3c554d' },
  { id: 'grouper',  name: 'Reef Grouper',      rarity: 3, kg: [3.0, 11.0],  price: 40,  spots: [2],       phases: [0, 1, 2], shape: 'deep',  fight: 0.85, body: '#8a5a44', belly: '#d9b48f', fin: '#63402e', stripe: '#e8c39a' },
  { id: 'eel',      name: 'Lantern Eel',       rarity: 3, kg: [0.8, 3.2],   price: 58,  spots: [1, 2],    phases: [2],       shape: 'long',  fight: 0.70, body: '#3d4a7a', belly: '#93a5d8', fin: '#2a3460', stripe: '#ffd166' },
  { id: 'tuna',     name: 'Volcano Tuna',      rarity: 3, kg: [4.0, 14.0],  price: 52,  spots: [2],       phases: [0, 1],    shape: 'sleek', fight: 0.92, body: '#46617e', belly: '#cfdde8', fin: '#2e4359', stripe: '#e2725b' },
  { id: 'marlin',   name: 'Starlight Marlin',  rarity: 4, kg: [8.0, 26.0],  price: 95,  spots: [2],       phases: [2],       shape: 'sleek', fight: 1.00, body: '#33415e', belly: '#b9c8e2', fin: '#222e47', stripe: '#ffd166' },
];

export const SPOTS = [
  { id: 0, name: 'Jetty Shallows', unlock: 0,   depth: 'knee-deep sparkle', tint: [64, 145, 160] },
  { id: 1, name: 'Mangrove Shade', unlock: 60,  depth: 'root-tangled calm', tint: [43, 110, 96] },
  { id: 2, name: 'Deep Channel',   unlock: 180, depth: 'where the big ones pass', tint: [30, 74, 120] },
];

// Rods throw further and forgive more tension; line raises the cap
// again; bait bends the species table toward rarity (and the night).
export const RODS = [
  { name: 'Bamboo Rod',   price: 0,   cast: 0.72, tension: 1.00 },
  { name: 'Carbon Cast',  price: 90,  cast: 0.88, tension: 1.18 },
  { name: 'Tidecaller',   price: 240, cast: 1.00, tension: 1.38 },
];
export const LINES = [
  { name: 'Hemp Line',    price: 0,   tension: 1.00 },
  { name: 'Braided Line', price: 70,  tension: 1.22 },
  { name: 'Moonthread',   price: 190, tension: 1.45 },
];
export const BAITS = [
  { name: 'Bread Crumb',  price: 0,  pack: 99, luck: 0.00, night: 0.0 },
  { name: 'Shrimp Paste', price: 12, pack: 6,  luck: 0.16, night: 0.1 },
  { name: 'Glow Lure',    price: 30, pack: 4,  luck: 0.30, night: 0.9 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// Weighted draw of who takes the bait: spot and phase gate the table,
// cast distance and bait luck tilt it toward the rare end.
export function drawSpecies(rng, spot, phase, castFrac, bait) {
  const pool = SPECIES.filter((s) => s.spots.includes(spot) && s.phases.includes(phase));
  const table = pool.length ? pool : SPECIES.filter((s) => s.spots.includes(spot));
  let total = 0;
  const weights = table.map((s) => {
    let w = [100, 46, 20, 8, 2.4][s.rarity];
    w *= 1 + castFrac * s.rarity * 0.55;          // far water, rarer fish
    w *= 1 + bait.luck * s.rarity * 1.6;          // good bait, rarer fish
    if (phase === 2) w *= 1 + bait.night * s.rarity * 0.8;
    total += w;
    return w;
  });
  let roll = rng.next() * total;
  for (let i = 0; i < table.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return table[i];
  }
  return table[table.length - 1];
}

// A caught fish: species, a weight skewed small, and its market value.
export function rollCatch(rng, species) {
  const t = Math.pow(rng.next(), 1.6);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const value = Math.max(1, Math.round(kg * species.price));
  return { species, kg, value };
}
