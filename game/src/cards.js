// Card catalogue for Tidebound: four lantern suits, five card kinds.
// Suits are told apart by colour AND shape: ember diamond, tide circle,
// gale triangle, stone star. Each suit counters one other (see BEATS).

export const SUITS = {
  ember: { label: 'Ember', glyph: '◆', icon: '🔥' },
  tide:  { label: 'Tide',  glyph: '●', icon: '🌊' },
  gale:  { label: 'Gale',  glyph: '▲', icon: '🌪' },
  stone: { label: 'Stone', glyph: '✦', icon: '⛰' },
};

// Counter wheel: a strike whose suit beats the foe's last-played suit hits +2.
export const BEATS = { ember: 'gale', gale: 'stone', stone: 'tide', tide: 'ember' };

const T = (name, suit, kind, cost, power, text, icon, rarity = 'common') =>
  ({ name, suit, kind, cost, power, text, icon, rarity });

// kind: strike = damage, ward = shield, mend = heal, surge = draw+energy,
// hex = damage and the foe loses 1 energy next turn.
export const CATALOGUE = [
  T('Ember Lash',      'ember', 'strike', 1, 4,  'Deal 4 damage.', '🔥'),
  T('Cinder Volley',   'ember', 'strike', 2, 7,  'Deal 7 damage.', '☄'),
  T('Lantern Pyre',    'ember', 'strike', 3, 11, 'Deal 11 damage.', '🏮', 'rare'),
  T('Ashen Aegis',     'ember', 'ward',   1, 5,  'Gain 5 shield.', '🛡'),
  T('Kindleheart',     'ember', 'mend',   2, 6,  'Restore 6 life.', '❤'),
  T('Spark Snare',     'ember', 'hex',    2, 4,  'Deal 4. Foe loses 1 energy next turn.', '⚡'),

  T('Tide Jab',        'tide', 'strike', 1, 4,  'Deal 4 damage.', '💧'),
  T('Riptide Cut',     'tide', 'strike', 2, 7,  'Deal 7 damage.', '🌊'),
  T('Drowned Bell',    'tide', 'strike', 3, 11, 'Deal 11 damage.', '🔔', 'rare'),
  T('Foamwall',        'tide', 'ward',   1, 5,  'Gain 5 shield.', '🫧'),
  T('Moonwell Sip',    'tide', 'mend',   2, 7,  'Restore 7 life.', '🌙'),
  T('Undertow',        'tide', 'surge',  1, 2,  'Draw 2 cards.', '🌀'),

  T('Gale Flick',      'gale', 'strike', 1, 4,  'Deal 4 damage.', '🍃'),
  T('Crosswind Slash', 'gale', 'strike', 2, 7,  'Deal 7 damage.', '🌪'),
  T('Storm Lantern',   'gale', 'strike', 3, 11, 'Deal 11 damage.', '⚡', 'rare'),
  T('Zephyr Veil',     'gale', 'ward',   2, 9,  'Gain 9 shield.', '🪁'),
  T('Second Wind',     'gale', 'surge',  0, 1,  'Draw 1 card. Gain 1 energy.', '🌬'),
  T('Gust Hex',        'gale', 'hex',    2, 4,  'Deal 4. Foe loses 1 energy next turn.', '🎐'),

  T('Stone Toss',      'stone', 'strike', 1, 5,  'Deal 5 damage.', '🪨'),
  T('Quarry Slam',     'stone', 'strike', 3, 12, 'Deal 12 damage.', '⛰', 'rare'),
  T('Bastion Root',    'stone', 'ward',   2, 10, 'Gain 10 shield.', '🏰'),
  T('Moss Poultice',   'stone', 'mend',   1, 4,  'Restore 4 life.', '🌿'),
  T('Pebble Ward',     'stone', 'ward',   1, 5,  'Gain 5 shield.', '🧱'),
  T('Grave Lantern',   'stone', 'hex',    3, 7,  'Deal 7. Foe loses 1 energy next turn.', '🕯', 'rare'),
];

let uid = 0;
export function makeCard(template) {
  return { ...template, id: ++uid };
}

export function buildDeck(rng) {
  const deck = [];
  for (const t of CATALOGUE) {
    deck.push(makeCard(t));
    if (t.rarity === 'common') deck.push(makeCard(t));
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardByName(name) {
  const t = CATALOGUE.find(c => c.name === name);
  return makeCard(t);
}
