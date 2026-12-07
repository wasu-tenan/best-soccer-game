// WebAudio synth: every sound is generated in code, no audio files.
// The context starts only after the first user gesture (autoplay rule).

export function createAudio() {
  let ctx = null;
  let master = null;
  let crowdGain = null;
  let muted = false;
  let crowdStarted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume();
    startCrowdAmbience();
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  function startCrowdAmbience() {
    if (!ctx || crowdStarted) return;
    crowdStarted = true;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.05;
    src.connect(filter);
    filter.connect(crowdGain);
    crowdGain.connect(master);
    src.start();
  }

  return {
    unlock,
    setMuted(m) {
      muted = m;
      if (master) master.gain.value = m ? 0 : 0.5;
    },
    isMuted() { return muted; },
    kickThump(power) {
      tone(140, 0.12, 'sine', 0.5 + power * 0.4, 55);
      noiseBurst(0.06, 0.25, 900);
    },
    passTick() { tone(520, 0.06, 'triangle', 0.22, 380); },
    uiBlip() { tone(760, 0.07, 'sine', 0.2, 990); },
    countdownBeep(final) { tone(final ? 880 : 440, final ? 0.3 : 0.12, 'square', 0.18); },
    whistleBlast(long) {
      tone(2350, long ? 0.7 : 0.28, 'square', 0.16);
      tone(2480, long ? 0.7 : 0.28, 'square', 0.1);
    },
    postClang() {
      tone(1180, 0.35, 'square', 0.22, 1150);
      tone(1770, 0.3, 'square', 0.12, 1720);
    },
    goalCheer() {
      noiseBurst(1.6, 0.5, 1100);
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => tone(f, 0.35, 'triangle', 0.22), i * 90);
      });
      if (crowdGain && ctx) crowdGain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.3);
    },
    crowdSwell(level) {
      if (crowdGain && ctx) {
        crowdGain.gain.linearRampToValueAtTime(0.05 + level * 0.09, ctx.currentTime + 0.4);
        setTimeout(() => {
          if (crowdGain && ctx) crowdGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 1.2);
        }, 900);
      }
    },
  };
}
