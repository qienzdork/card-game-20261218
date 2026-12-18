// Tidebound boot + input: mouse clicks, number keys 1-6, Enter/Space ends
// the turn, R restarts, H shows rules. ?shot=title|table|win|loss sets up a
// deterministic scene so screenshots are real renders of this code.
import { cardByName, SUITS } from './cards.js';
import { chooseAiCard, newDuel, playCard, startTurn } from './engine.js';
import { cardHtml, confettiRain, floatNumber, hideOverlay, renderTable, shakeTable, showOverlay } from './render.js';
import { sfx } from './sound.js';

let state = newDuel(20261218);
let selectedId = null;
let aiTimer = null;

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));

function describe(ev) {
  const who = ev.actor === state.you ? 'You play' : 'The Warden plays';
  const bonus = ev.bonus ? ` (<b>${ev.notes.join(', ')}</b>)` : '';
  const c = ev.card;
  if (c.kind === 'strike' || c.kind === 'hex')
    return `${who} <b>${c.name}</b>${bonus} — ⚔ ${ev.amount}${ev.blocked ? `, 🛡 blocked ${ev.blocked}` : ''}!`;
  if (c.kind === 'ward') return `${who} <b>${c.name}</b>${bonus} — 🛡 +${ev.amount} shield.`;
  if (c.kind === 'mend') return `${who} <b>${c.name}</b>${bonus} — ❤ +${ev.amount} life.`;
  return `${who} <b>${c.name}</b> — 🃏 draw ${c.power}.`;
}

function fxFor(ev) {
  sfx[ev.card.kind] ? sfx[ev.card.kind]() : sfx.play();
  const foeSide = ev.actor === state.you;
  if (ev.card.kind === 'strike' || ev.card.kind === 'hex') {
    floatNumber(`-${ev.amount - ev.blocked} ❤`, '#ff7a5c', foeSide);
    if (ev.blocked) floatNumber(`🛡 ${ev.blocked}`, '#9fd8ff', foeSide);
    shakeTable();
  } else if (ev.card.kind === 'ward') floatNumber(`+${ev.amount} 🛡`, '#9fd8ff', !foeSide);
  else if (ev.card.kind === 'mend') floatNumber(`+${ev.amount} ❤`, '#7ee081', !foeSide);
  else floatNumber(`+${ev.card.power} 🃏`, '#ffd76a', !foeSide);
}

function render() { renderTable(state, selectedId, playFromHand); }

function playFromHand(card) {
  if (state.phase !== 'yours' || state.winner) return;
  if (selectedId !== card.id && card.cost > 0 && state.you.hand.length > 1) {
    // First click lifts the card to preview its bonus; second click plays it.
    // Cheap cards still need the confirm so Resonance choices stay deliberate.
    selectedId = card.id;
    render();
    return;
  }
  selectedId = null;
  const ev = playCard(state, state.you, state.foe, card);
  if (!ev) return;
  state.log = describe(ev);
  fxFor(ev);
  render();
  if (state.winner) endDuel();
}

async function endTurn() {
  if (state.phase !== 'yours' || state.winner) return;
  selectedId = null;
  state.phase = 'foe';
  sfx.turn();
  state.log = 'You lower your lantern. <b>The Warden</b> answers…';
  render();
  startTurn(state, state.foe);
  render();
  await wait(650);
  while (!state.winner) {
    const card = chooseAiCard(state);
    if (!card) break;
    const ev = playCard(state, state.foe, state.you, card);
    if (!ev) break;
    state.log = describe(ev);
    fxFor(ev);
    render();
    await wait(880);
  }
  if (state.winner) { endDuel(); return; }
  state.turn++;
  state.phase = 'yours';
  startTurn(state, state.you);
  state.log = `Turn ${state.turn}. The Warden's hand is face-up — <b>read it and counter</b>.`;
  sfx.turn();
  render();
}

function statsHtml() {
  const s = state.stats;
  return `<div class="stats">
    <span><b>${state.turn}</b>turns</span>
    <span><b>${s.played}</b>cards played</span>
    <span><b>${s.damage}</b>damage dealt</span>
    <span><b>${s.resonances}</b>Resonances</span>
    <span><b>${s.counters}</b>counter-suits</span></div>`;
}

function endDuel() {
  render();
  const won = state.winner === state.you;
  if (won) { sfx.win(); confettiRain(); } else sfx.loss();
  showOverlay(`<div class="panel">
    <div class="verdict ${won ? 'win' : 'loss'}">${won ? '🏆 VICTORY' : '💀 DEFEAT'}</div>
    <div class="subtitle">${won
      ? 'THE DROWNED BELL FALLS SILENT — YOUR LANTERN BURNS ON'
      : 'YOUR LANTERN SINKS BENEATH THE TIDE'}</div>
    <p style="font-size:19px">Final life — You ❤ <b>${state.you.hp}</b> · The Warden ❤ <b>${state.foe.hp}</b></p>
    ${statsHtml()}
    <button class="big-btn" id="again-btn" type="button">↻ Duel Again (R)</button>
  </div>`);
  $('again-btn').addEventListener('click', () => startDuel());
}

function rulesHtml() {
  return `<div class="rules-row">
    <div class="rule-box"><h3>⚔ THE DUEL</h3>Both keepers start at ❤ 30. Spend ⚡ energy to play cards from your hand. First to drop the other to 0 wins. Shield 🛡 absorbs damage, then fades by half each round.</div>
    <div class="rule-box"><h3>✦ RESONANCE + COUNTER</h3>Play two cards of the <b>same suit</b> in one turn: the second gains <b>+3</b>. Strike with a suit that <b>counters</b> the Warden's last suit for <b>+2</b>.</div>
    <div class="rule-box"><h3>🂠 OPEN HANDS</h3>The Warden's hand is <b>face-up</b> — read its strikes, ward before the big one, mend before the hex. Click a card twice (or press 1–6 twice) to play it. Enter ends your turn.</div>
  </div>
  <p class="suit-line"><span style="color:#ff8a5c">◆ Ember 🔥</span> ▸ <span style="color:#7ee081">▲ Gale 🌪</span> ▸ <span style="color:#c99bff">✦ Stone ⛰</span> ▸ <span style="color:#2ec4e6">● Tide 🌊</span> ▸ <span style="color:#ff8a5c">◆ Ember</span></p>`;
}

function showTitle() {
  state.phase = 'title';
  render();
  const fan = ['Lantern Pyre', 'Drowned Bell', 'Storm Lantern', 'Quarry Slam']
    .map(n => { const c = cardByName(n); return `<div class="card suit-${c.suit} rarity-rare">${cardHtml(c)}</div>`; })
    .join('');
  showOverlay(`<div class="panel">
    <div class="game-title">TIDEBOUND</div>
    <div class="subtitle">DUEL OF THE FOUR LANTERNS</div>
    <div class="fan">${fan}</div>
    ${rulesHtml()}
    <button class="big-btn" id="start-btn" type="button">🏮 Light Your Lantern — Start Duel</button>
    <p style="margin-top:10px;color:#c9b98f">Mouse + keyboard · 1–6 select · Enter end turn · R restart · H rules</p>
  </div>`);
  $('start-btn').addEventListener('click', () => startDuel());
}

function startDuel(seed) {
  clearTimeout(aiTimer);
  state = newDuel(seed ?? ((Math.random() * 1e9) | 0));
  state.phase = 'yours';
  selectedId = null;
  state.foe.shield = 4; // the Warden starts warded: you move first
  startTurn(state, state.you);
  hideOverlay();
  render();
}

// Deterministic scenes for screenshots: real game state, real rendering.
function shotScene(name) {
  document.body.classList.add('no-anim'); // settled frame for the render
  state = newDuel(424242);
  const setHand = (who, names) => { who.hand = names.map(cardByName); };
  if (name === 'title') {
    setHand(state.you, ['Ember Lash', 'Foamwall', 'Riptide Cut', 'Second Wind', 'Stone Toss']);
    setHand(state.foe, ['Tide Jab', 'Ashen Aegis', 'Crosswind Slash', 'Moss Poultice', 'Spark Snare']);
    showTitle();
    return;
  }
  state.phase = 'yours';
  state.turn = 4;
  Object.assign(state.you, { hp: 22, shield: 5, energy: 4, maxEnergy: 6 });
  Object.assign(state.foe, { hp: 17, shield: 3, energy: 2, maxEnergy: 6 });
  setHand(state.you, ['Cinder Volley', 'Lantern Pyre', 'Foamwall', 'Moonwell Sip', 'Gale Flick']);
  setHand(state.foe, ['Drowned Bell', 'Bastion Root', 'Ember Lash', 'Undertow', 'Gust Hex']);
  state.you.deck = state.you.deck.slice(0, 18);
  state.foe.deck = state.foe.deck.slice(0, 16);
  state.you.discard = state.you.deck.splice(0, 6);
  state.foe.discard = state.foe.deck.splice(0, 7);
  state.playedYou = cardByName('Ember Lash');
  state.playedFoe = cardByName('Tide Jab');
  state.chainSuit = 'ember'; state.chainCount = 1;
  state.foe.lastSuit = 'gale';
  state.log = 'You play <b>Ember Lash</b> — ⚔ 4! Chain another <b>◆ Ember</b> card for +3 Resonance, and Ember counters the Warden\'s ▲ Gale for +2.';
  selectedId = state.you.hand[0].id;
  if (name === 'win' || name === 'loss') {
    state.stats = { played: 14, damage: 37, resonances: 3, counters: 2 };
    if (name === 'win') { state.foe.hp = 0; state.you.hp = 14; state.winner = state.you; }
    else { state.you.hp = 0; state.foe.hp = 9; state.winner = state.foe; }
    state.phase = 'over';
    render();
    const won = name === 'win';
    showOverlay(`<div class="panel">
      <div class="verdict ${won ? 'win' : 'loss'}">${won ? '🏆 VICTORY' : '💀 DEFEAT'}</div>
      <div class="subtitle">${won
        ? 'THE DROWNED BELL FALLS SILENT — YOUR LANTERN BURNS ON'
        : 'YOUR LANTERN SINKS BENEATH THE TIDE'}</div>
      <p style="font-size:19px">Final life — You ❤ <b>${state.you.hp}</b> · The Warden ❤ <b>${state.foe.hp}</b></p>
      ${statsHtml()}
      <button class="big-btn" type="button">↻ Duel Again (R)</button>
    </div>`);
    return;
  }
  render();
}

$('end-turn').addEventListener('click', endTurn);
$('restart').addEventListener('click', () => startDuel());
$('help-btn').addEventListener('click', showTitle);

document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'r') { startDuel(); return; }
  if (k === 'h') { showTitle(); return; }
  if (state.phase === 'title' && (k === 'enter' || k === ' ')) { startDuel(); return; }
  if (k === 'enter' || k === ' ') { e.preventDefault(); endTurn(); return; }
  const n = parseInt(k, 10);
  if (n >= 1 && n <= state.you.hand.length) playFromHand(state.you.hand[n - 1]);
});

const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotScene(shot);
else showTitle();
