// Tiny WebAudio synth: no audio files, every sound is two oscillators.
let ctx = null;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  try {
    const ac = audio(), t = ac.currentTime;
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* sound is decoration; never break the duel */ }
}
export const sfx = {
  play:   () => { tone(520, 0.14, 'triangle', 0.14, 880); },
  strike: () => { tone(190, 0.22, 'sawtooth', 0.13, 60); tone(880, 0.1, 'square', 0.05, 440); },
  ward:   () => { tone(392, 0.25, 'sine', 0.13); tone(587, 0.3, 'sine', 0.1); },
  mend:   () => { tone(523, 0.2, 'sine', 0.11); setTimeout(() => tone(784, 0.28, 'sine', 0.11), 90); },
  surge:  () => { tone(660, 0.16, 'triangle', 0.11, 1180); },
  hex:    () => { tone(740, 0.3, 'sawtooth', 0.07, 233); },
  turn:   () => { tone(440, 0.12, 'triangle', 0.1); },
  win:    () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.14), i * 140)),
  loss:   () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.42, 'sine', 0.13), i * 170)),
};
