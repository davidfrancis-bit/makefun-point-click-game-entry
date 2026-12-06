// All sound is synthesised with WebAudio: no audio files, nothing fetched.
// A soft wind bed under everything, and short blips for clicks, pickups, the
// key turning, and the lamp catching. Audio starts only after a user gesture.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    wind: null,
    /** Create the context on the first gesture; safe to call more than once. */
    ensure() {
      if (audio.ctx) {
        if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
        return;
      }
      try {
        const Ctx = window.AudioContext ?? window.webkitAudioContext;
        if (!Ctx) return;
        audio.ctx = new Ctx();
        audio.startWind();
      } catch {
        audio.ctx = null;
      }
    },
    /** The wind bed: looped filtered noise, quiet enough to sit under everything. */
    startWind() {
      if (!audio.ctx) return;
      const length = audio.ctx.sampleRate * 2;
      const buffer = audio.ctx.createBuffer(1, length, audio.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3;
      }
      const source = audio.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = audio.ctx.createGain();
      gain.gain.value = 0.05;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(audio.ctx.destination);
      source.start();
      audio.wind = gain;
    },
    /** One short tone: frequency, length, shape and volume. */
    tone(freq, duration, type, volume, when = 0) {
      if (!audio.ctx || audio.muted) return;
      const start = audio.ctx.currentTime + when;
      const osc = audio.ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const gain = audio.ctx.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(audio.ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    },
    /** Play a named game sound. */
    play(name) {
      if (!audio.ctx || audio.muted) return;
      switch (name) {
        case 'click':
          audio.tone(660, 0.07, 'sine', 0.12);
          break;
        case 'walk':
          audio.tone(220, 0.05, 'triangle', 0.05);
          break;
        case 'pickup':
          audio.tone(523, 0.12, 'sine', 0.14);
          audio.tone(784, 0.18, 'sine', 0.14, 0.09);
          break;
        case 'talk':
          audio.tone(392, 0.1, 'triangle', 0.1);
          audio.tone(330, 0.14, 'triangle', 0.1, 0.08);
          break;
        case 'trade':
          audio.tone(587, 0.12, 'sine', 0.14);
          audio.tone(880, 0.2, 'sine', 0.14, 0.1);
          break;
        case 'unlock':
          audio.tone(180, 0.16, 'square', 0.08);
          audio.tone(240, 0.2, 'square', 0.08, 0.12);
          break;
        case 'pour':
          audio.tone(300, 0.25, 'sine', 0.07);
          audio.tone(240, 0.3, 'sine', 0.07, 0.1);
          break;
        case 'light':
          audio.tone(523, 0.15, 'sine', 0.16);
          audio.tone(659, 0.15, 'sine', 0.16, 0.1);
          audio.tone(784, 0.3, 'sine', 0.16, 0.2);
          audio.tone(1047, 0.4, 'sine', 0.12, 0.3);
          break;
        case 'error':
          audio.tone(160, 0.18, 'sawtooth', 0.06);
          break;
        case 'go':
          audio.tone(440, 0.1, 'triangle', 0.08);
          audio.tone(494, 0.14, 'triangle', 0.08, 0.09);
          break;
        default:
          audio.tone(440, 0.06, 'sine', 0.08);
          break;
      }
    },
    /** Mute or unmute everything, including the wind. */
    setMuted(muted) {
      audio.muted = muted;
      if (audio.wind) audio.wind.gain.value = muted ? 0 : 0.05;
    },
  };
  return audio;
}
