// Spoken narration with the browser's text-to-speech.
// iPhone Safari only speaks after a tap, so unlock() is called from a button press.

let enabled = true;
let voice = null;

function pickVoice() {
  const voices = window.speechSynthesis?.getVoices() || [];
  voice =
    voices.find((v) => /en[-_](US|GB)/i.test(v.lang) && /Daniel|Samantha|Karen|Moira|Arthur/i.test(v.name)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    null;
}

if (window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.onvoiceschanged = pickVoice;
}

export function setEnabled(on) {
  enabled = on;
  if (!on) stop();
}

export function isEnabled() {
  return enabled;
}

export function supported() {
  return !!window.speechSynthesis;
}

// Speak a line. Lines queue up and play in order.
export function say(text) {
  if (!enabled || !text || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice?.lang || 'en-US';
  u.rate = 0.92;
  u.pitch = 0.9;
  window.speechSynthesis.speak(u);
}

export function stop() {
  window.speechSynthesis?.cancel();
}

// Call inside a tap handler before the first say().
export function unlock() {
  if (!window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  window.speechSynthesis.speak(u);
}

// A soft bell, so players hear when the night starts and ends even with narration off.
let audio = null;
export function chime(kind = 'soft') {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const notes = kind === 'morning' ? [523, 659, 784] : kind === 'night' ? [392, 330, 262] : [660];
    notes.forEach((f, i) => {
      const o = audio.createOscillator();
      const gain = audio.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t0 = audio.currentTime + i * 0.22;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.18, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
      o.connect(gain).connect(audio.destination);
      o.start(t0);
      o.stop(t0 + 1);
    });
  } catch {
    // No audio. Fine.
  }
}
