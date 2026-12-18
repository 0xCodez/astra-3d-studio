// Frequency in Hz, relative pressure and decay to −60 dB in seconds.
// A close pair beats around the prime. Higher modes decay sooner than the hum.
const MODES = [
  [241, 0.34, 3.1], [481, 0.86, 3.4], [482.7, 0.29, 3.2], [578, 0.42, 2.2],
  [718, 0.18, 1.95], [966, 0.55, 1.68], [1303, 0.27, 1.34],
  [1816, 0.14, 0.85], [2537, 0.1, 0.34], [4120, 0.08, 0.067],
];

export function chime() {
  let context, bus;
  let muted = false;
  function silence() {
    if (!bus) return;
    bus.gain.setTargetAtTime(0, context.currentTime, 0.008);
    bus = null;
  }
  return {
    unlock() {
      if (muted || !window.AudioContext) return;
      context ??= new AudioContext({ latencyHint: 'interactive' });
      if (context.state === 'suspended') context.resume().catch(() => {});
    },
    mute(value) {
      muted = value;
      if (value) silence();
    },
    silence,
    get status() { return muted ? 'muted' : context?.state ?? 'locked'; },
    strike({ speed }) {
      if (muted || !context) return;
      if (!bus) {
        bus = context.createGain();
        bus.connect(context.destination);
      }
      const hit = Math.min(1, speed / 0.95);
      const start = context.currentTime + 0.003;
      for (const [hz, level, decay] of MODES) {
        const wave = context.createOscillator(), gain = context.createGain();
        wave.frequency.value = hz;
        const peak = 0.115 * level * hit ** (hz > 1200 ? 1.5 : 0.83);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(peak, start + 0.0018);
        gain.gain.exponentialRampToValueAtTime(peak * 0.001, start + decay);
        wave.connect(gain).connect(bus);
        wave.start(start);
        wave.stop(start + decay);
      }
    },
  };
}
