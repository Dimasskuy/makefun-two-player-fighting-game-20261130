// Synthesised sound effects, made with the Web Audio API: no audio files, no
// network. The context is created on the first user gesture, so the page never
// tries to play before the browser allows it. Every call is safe before that.

export function createAudio() {
  let context = null;
  let master = null;

  /** Build the context on a gesture (Enter, click); returns false when refused. */
  function ensure() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.4;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(startFreq, endFreq, duration, type, volume, when = 0) {
    if (context === null || master === null) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, startFreq), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noise(duration, volume, lowFreq) {
    if (context === null || master === null) return;
    const t0 = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  return {
    ensure,
    /** A thud: low sine drop plus a burst of noise. */
    punch(heavy) {
      if (context === null) return;
      tone(heavy ? 160 : 220, 55, heavy ? 0.16 : 0.09, 'sine', heavy ? 0.9 : 0.6);
      noise(heavy ? 0.12 : 0.07, heavy ? 0.5 : 0.35, heavy ? 900 : 1400);
    },
    /** A blocked blow: a short metallic click. */
    block() {
      if (context === null) return;
      tone(900, 500, 0.06, 'square', 0.25);
      noise(0.05, 0.2, 3000);
    },
    /** A jump: a quick rising blip. */
    jump() {
      if (context === null) return;
      tone(280, 520, 0.1, 'sine', 0.25);
    },
    /** A special: a rising whoosh with a bright tail. */
    special() {
      if (context === null) return;
      tone(180, 900, 0.28, 'sawtooth', 0.25);
      noise(0.3, 0.3, 2200);
      tone(1200, 1800, 0.18, 'sine', 0.15, 0.12);
    },
    /** The round's end: a low boom and a falling tone. */
    ko() {
      if (context === null) return;
      tone(120, 30, 0.7, 'sine', 0.9);
      noise(0.5, 0.5, 500);
      tone(660, 220, 0.5, 'triangle', 0.3, 0.1);
    },
    /** A menu click. */
    click() {
      if (context === null) return;
      tone(700, 900, 0.05, 'square', 0.2);
    },
    /** The round's opening bell. */
    bell() {
      if (context === null) return;
      tone(880, 880, 0.12, 'triangle', 0.4);
      tone(1320, 1320, 0.2, 'triangle', 0.25, 0.1);
    },
  };
}
