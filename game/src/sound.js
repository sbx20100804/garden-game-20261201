// Tiny synthesized sound effects (WebAudio, no audio files): a soft thock for
// planting, a patter for watering, a little arpeggio for harvest, a coin chime
// for sales, and a low buzz for mistakes. M toggles mute.
export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur, gain) {
    const ac = ensure();
    if (!ac || muted) return;
    const t = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const g = ac.createGain();
    g.gain.value = gain;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(t);
  }

  return {
    plant() { tone(180, 0.12, 'triangle', 0.16); tone(120, 0.1, 'sine', 0.12, 0.03); },
    water() { noise(0.28, 0.1); },
    harvest() { tone(523, 0.12, 'sine', 0.14); tone(659, 0.12, 'sine', 0.14, 0.07); tone(784, 0.18, 'sine', 0.14, 0.14); },
    coin() { tone(988, 0.1, 'sine', 0.12); tone(1319, 0.16, 'sine', 0.12, 0.07); },
    buy() { tone(392, 0.1, 'triangle', 0.12); tone(523, 0.14, 'triangle', 0.12, 0.06); },
    error() { tone(140, 0.18, 'sawtooth', 0.07); },
    day() { tone(330, 0.14, 'sine', 0.1); tone(440, 0.2, 'sine', 0.1, 0.1); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
