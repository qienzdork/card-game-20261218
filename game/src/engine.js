// Duel engine: state, turn flow, Resonance + counter-suit bonuses, and the
// Warden AI. Pure logic — rendering and sound live in their own modules.
import { BEATS, buildDeck } from './cards.js';

export const MAX_HP = 30;
export const HAND_LIMIT = 6;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeDuelist(name, title, rng) {
  return {
    name, title, hp: MAX_HP, shield: 0, energy: 0, maxEnergy: 3,
    deck: buildDeck(rng), hand: [], discard: [], energyDebt: 0, lastSuit: null,
  };
}

export function newDuel(seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry32(seed);
  const state = {
    rng, turn: 1, phase: 'title', // title | yours | foe | over
    you: makeDuelist('You', 'Keeper of the Low Lantern', rng),
    foe: makeDuelist('The Warden', 'Keeper of the Drowned Bell', rng),
    playedYou: null, playedFoe: null, chainSuit: null, chainCount: 0,
    log: 'The lanterns are lit. Your move, Keeper.',
    stats: { played: 0, damage: 0, resonances: 0, counters: 0 },
    winner: null,
  };
  drawCards(state, state.you, 3); // +2 from the first startTurn = opening 5
  drawCards(state, state.foe, 5);
  return state;
}

export function drawCards(state, who, n) {
  for (let i = 0; i < n; i++) {
    if (who.hand.length >= HAND_LIMIT) return;
    if (who.deck.length === 0) {
      who.deck = who.discard.splice(0);
      for (let k = who.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        [who.deck[k], who.deck[j]] = [who.deck[j], who.deck[k]];
      }
      if (who.deck.length === 0) return;
    }
    who.hand.push(who.deck.pop());
  }
}

export function startTurn(state, who) {
  who.maxEnergy = Math.min(6, 2 + state.turn);
  who.energy = Math.max(0, who.maxEnergy - who.energyDebt);
  who.energyDebt = 0;
  who.shield = Math.floor(who.shield / 2); // wards fade by half each round
  state.chainSuit = null;
  state.chainCount = 0;
  drawCards(state, who, 2);
}

// Bonus preview so the UI (and AI) can show exactly what a card will do.
export function previewPlay(state, actor, foe, card) {
  let bonus = 0;
  const notes = [];
  if (state.chainSuit === card.suit && state.chainCount >= 1) {
    bonus += 3; notes.push('Resonance +3');
  }
  if ((card.kind === 'strike' || card.kind === 'hex') && foe.lastSuit && BEATS[card.suit] === foe.lastSuit) {
    bonus += 2; notes.push('Counter-suit +2');
  }
  return { bonus, notes, total: card.power + bonus };
}

// Plays a card; returns an event describing what happened for fx/log.
export function playCard(state, actor, foe, card) {
  const idx = actor.hand.indexOf(card);
  if (idx < 0 || card.cost > actor.energy || state.winner) return null;
  actor.hand.splice(idx, 1);
  actor.energy -= card.cost;
  actor.discard.push(card);
  const { bonus, notes, total } = previewPlay(state, actor, foe, card);
  if (state.chainSuit === card.suit) state.chainCount++;
  else { state.chainSuit = card.suit; state.chainCount = 1; }
  if (bonus >= 3 && actor === state.you) state.stats.resonances++;
  if (notes.some(n => n.startsWith('Counter')) && actor === state.you) state.stats.counters++;
  actor.lastSuit = card.suit;
  if (actor === state.you) { state.playedYou = card; state.stats.played++; }
  else state.playedFoe = card;

  const ev = { card, actor, bonus, notes, amount: total, blocked: 0 };
  if (card.kind === 'strike' || card.kind === 'hex') {
    ev.blocked = Math.min(foe.shield, total);
    foe.shield -= ev.blocked;
    foe.hp = Math.max(0, foe.hp - (total - ev.blocked));
    if (actor === state.you) state.stats.damage += total - ev.blocked;
    if (card.kind === 'hex') foe.energyDebt += 1;
  } else if (card.kind === 'ward') {
    actor.shield += total;
  } else if (card.kind === 'mend') {
    actor.hp = Math.min(MAX_HP, actor.hp + total);
  } else if (card.kind === 'surge') {
    drawCards(state, actor, card.power);
    if (card.cost === 0) actor.energy += 1;
  }
  if (foe.hp <= 0) { state.winner = actor; state.phase = 'over'; }
  return ev;
}

// The Warden reads the same open table you do: it hunts lethal, mends when
// hurt, wards against a heavy hand, and chains Resonance when it can.
export function chooseAiCard(state) {
  const foe = state.foe, you = state.you;
  const playable = foe.hand.filter(c => c.cost <= foe.energy);
  if (!playable.length) return null;
  const yourThreat = you.hand
    .filter(c => c.kind === 'strike' || c.kind === 'hex')
    .reduce((s, c) => s + c.power, 0);
  let best = null, bestScore = -Infinity;
  for (const card of playable) {
    const { total } = previewPlay(state, foe, you, card);
    let score = total * 2 - card.cost;
    if (card.kind === 'strike' || card.kind === 'hex') {
      score += total * 2.2;
      if (total - you.shield >= you.hp) score += 500; // lethal
      if (card.kind === 'hex') score += 3;
    } else if (card.kind === 'mend') {
      score = foe.hp <= 12 ? total * 3.2 : total * 0.4;
      if (foe.hp >= MAX_HP - 2) score = -50;
    } else if (card.kind === 'ward') {
      score = yourThreat >= 10 ? total * 2.4 : total * 0.9;
    } else if (card.kind === 'surge') {
      score = 9 - foe.hand.length;
    }
    if (state.chainSuit === card.suit) score += 6; // chase Resonance
    score += state.rng() * 1.5;
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return bestScore > -20 ? best : null;
}
