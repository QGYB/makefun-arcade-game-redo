const NOTES = [48, 55, 60, 63, 48, 55, 58, 62, 44, 51, 56, 60, 46, 53, 58, 65];
const VOICES = {
  fire: [340, 170, 0.075, 'triangle', 0.035],
  thorn: [200, 119, 0.09, 'triangle', 0.035],
  kill: [380, 710, 0.12, 'sine', 0.09],
  bloom: [138, 39, 0.27, 'triangle', 0.19],
  hit: [108, 29, 0.34, 'sawtooth', 0.13],
  surge: [65, 39, 0.4, 'triangle', 0.125],
  pickup: [530, 1060, 0.18, 'sine', 0.12],
  wave: [330, 660, 0.3, 'triangle', 0.08],
};

export function createAudio() {
  let context;
  let bus;
  let muted = false;
  let beat = 0;
  let nextBeat = 0;
  function unlock() {
    if (!context && window.AudioContext) {
      context = new AudioContext();
      bus = context.createGain();
      bus.gain.value = muted ? 0 : 0.52;
      bus.connect(context.destination);
    }
    if (context?.state === 'suspended') context.resume().catch(() => {});
  }
  function tone(start, end, length, shape, volume, at = context.currentTime) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(start, at);
    oscillator.frequency.exponentialRampToValueAtTime(end, at + length);
    envelope.gain.setValueAtTime(0.001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + 0.014);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + length);
    oscillator.connect(envelope).connect(bus);
    oscillator.start(at);
    oscillator.stop(at + length + 0.005);
  }
  function toggle() {
    muted = !muted;
    if (bus) bus.gain.setTargetAtTime(muted ? 0 : 0.52, context.currentTime, 0.03);
    return muted;
  }
  function play(events, active) {
    if (!context || muted || context.state !== 'running') return;
    for (const event of new Set(events)) tone(...VOICES[event]);
    if (!active) return;
    if (nextBeat < context.currentTime - 0.1) nextBeat = context.currentTime;
    if (nextBeat > context.currentTime + 0.045) return;
    const midi = NOTES[beat % NOTES.length];
    const note = 440 * 2 ** ((midi - 69) / 12);
    tone(note, note * 0.997, 0.26, 'sine', 0.06, nextBeat);
    if (beat % 4 === 0) tone(note / 2, note / 2, 0.53, 'triangle', 0.075, nextBeat);
    beat++;
    nextBeat += 0.205;
  }
  return { unlock, toggle, play };
}
