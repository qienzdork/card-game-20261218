// DOM rendering: hero bars, hands, played cards, overlays, floating numbers.
import { SUITS } from './cards.js';
import { MAX_HP, previewPlay } from './engine.js';

const $ = id => document.getElementById(id);
export const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const KIND_BIG = {
  strike: c => `⚔ ${c.power}`,
  hex: c => `⚔ ${c.power} · −1⚡`,
  ward: c => `🛡 ${c.power}`,
  mend: c => `❤ ${c.power}`,
  surge: c => `🃏 +${c.power}`,
};

export function cardHtml(card, extra = '') {
  const suit = SUITS[card.suit];
  return `<span class="cost" title="Energy cost">${card.cost}</span>
    <span class="suit-gem" title="${suit.label} suit">${suit.glyph}</span>
    <span class="art">${card.icon}</span>
    <span class="name">${esc(card.name)}</span>
    <span class="kind">${suit.label} ${card.kind}</span>
    <span class="text">${esc(card.text)}</span>
    <span class="big">${KIND_BIG[card.kind](card)}</span>${extra}`;
}

function heroBar(el, who, face) {
  const pct = Math.max(0, (who.hp / MAX_HP) * 100);
  const pips = Array.from({ length: who.maxEnergy }, (_, i) =>
    `<span class="pip${i < who.energy ? '' : ' spent'}">⚡</span>`).join('');
  el.innerHTML = `
    <span class="portrait">${face}</span>
    <span class="who">${esc(who.name)}<small>${esc(who.title).toUpperCase()}</small></span>
    <span class="hpwrap">
      <span class="hptext">❤ ${who.hp} / ${MAX_HP}${who.shield ? ` <span class="shield">🛡 ${who.shield} shield</span>` : ''}</span>
      <span class="hpbar" style="display:block"><span class="hpfill${who.hp <= 9 ? ' low' : ''}" style="display:block;width:${pct}%"></span></span>
    </span>
    <span class="pips">${pips}<span>${who.energy}/${who.maxEnergy} energy</span></span>
    <span class="counts">🂠 Deck <b>${who.deck.length}</b> · Discard <b>${who.discard.length}</b> · Hand <b>${who.hand.length}</b></span>`;
}

export function renderTable(state, selectedId, onPlay) {
  heroBar($('foe-bar'), state.foe, '🗿');
  heroBar($('your-bar'), state.you, '🏮');

  $('foe-hand').innerHTML = state.foe.hand.map(c =>
    `<div class="card suit-${c.suit}${c.rarity === 'rare' ? ' rarity-rare' : ''}">${cardHtml(c)}</div>`).join('')
    || '<div class="counts">The Warden holds no cards…</div>';

  const yourTurn = state.phase === 'yours' && !state.winner;
  $('your-hand').innerHTML = '';
  state.you.hand.forEach((card, i) => {
    const btn = document.createElement('button');
    const affordable = card.cost <= state.you.energy;
    btn.className = `card suit-${card.suit}${card.rarity === 'rare' ? ' rarity-rare' : ''}` +
      (yourTurn && affordable ? ' playable' : '') +
      (yourTurn && !affordable ? ' unaffordable' : '') +
      (card.id === selectedId ? ' selected' : '');
    const preview = previewPlay(state, state.you, state.foe, card);
    btn.innerHTML = cardHtml(card, `<span class="key">${i + 1}</span>`);
    btn.title = preview.bonus ? `${card.name}: ${preview.notes.join(', ')} → ${preview.total}` : card.name;
    btn.disabled = !yourTurn || !affordable;
    btn.addEventListener('click', () => onPlay(card));
    $('your-hand').appendChild(btn);
  });

  $('played-foe').innerHTML = state.playedFoe
    ? `<div class="card suit-${state.playedFoe.suit}">${cardHtml(state.playedFoe)}</div>` : '';
  $('played-you').innerHTML = state.playedYou
    ? `<div class="card suit-${state.playedYou.suit}">${cardHtml(state.playedYou)}</div>` : '';

  $('turn-banner').textContent = state.winner
    ? (state.winner === state.you ? '🏆 VICTORY' : '💀 DEFEAT')
    : `⚔ TURN ${state.turn} — ${state.phase === 'yours' ? 'YOUR MOVE' : "WARDEN'S MOVE"}`;
  $('resonance').textContent = state.chainCount >= 1
    ? `${SUITS[state.chainSuit].glyph} ${SUITS[state.chainSuit].label} chain ×${state.chainCount} — play another ${SUITS[state.chainSuit].label} card for +3 Resonance!`
    : '◆ Ember ▸ ▲ Gale ▸ ✦ Stone ▸ ● Tide ▸ ◆ Ember — counter-suit strikes hit +2';
  $('log').innerHTML = state.log;
  $('end-turn').disabled = !yourTurn;
}

export function floatNumber(text, color, nearTop) {
  const el = document.createElement('div');
  el.className = 'float-num';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${42 + Math.random() * 16}%`;
  el.style.top = nearTop ? '13%' : '68%';
  $('fx-layer').appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

export function shakeTable() {
  const t = $('table');
  t.classList.remove('shake');
  void t.offsetWidth;
  t.classList.add('shake');
}

export function showOverlay(html) {
  const o = $('overlay');
  o.innerHTML = html;
  o.classList.add('show');
  return o;
}
export function hideOverlay() {
  const o = $('overlay');
  o.classList.remove('show');
  o.innerHTML = '';
}

export function confettiRain() {
  const colors = ['#ff6b35', '#2ec4e6', '#7ee081', '#c99bff', '#f2b53a'];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = `${2.2 + Math.random() * 2.4}s`;
    c.style.animationDelay = `${Math.random() * 0.9}s`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 6000);
  }
}
