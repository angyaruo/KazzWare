/** Procedural WebAudio ambient synth matched to current Scene OST mood and BPM. */
export function createAmbientAudio() {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let oscA: OscillatorNode | null = null;
  let oscB: OscillatorNode | null = null;
  let filter: BiquadFilterNode | null = null;
  let pulseTimer: ReturnType<typeof setInterval> | undefined;
  let playing = false;
  let currentMood = 'atmospheric';
  let currentBpm = 110;

  const chordsForMood = (mood: string): [number, number] => {
    const m = mood.toLowerCase();
    if (/chaos|danger|horror|thrill|dread|panic/.test(m)) return [110, 155.56]; // A2 + Eb3 tritone/minor feel
    if (/love|warm|chill|cozy|tender|soft|roman/.test(m)) return [130.81, 196]; // C3 + G3 warm fifth
    if (/sad|melancholy|ache|rain/.test(m)) return [146.83, 174.61]; // D3 + F3 minor third
    return [123.47, 185]; // B2 + F#3 nocturnal suspended mood
  };

  function pulseNote() {
    if (!ctx || !master || !filter || !playing) return;
    const [base] = chordsForMood(currentMood);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const scale = [2, 2.5, 3, 3.75];
    const ratio = scale[Math.floor(Math.random() * scale.length)];
    osc.frequency.value = base * ratio;
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    osc.stop(now + 1.15);
  }

  function applyMood() {
    if (!ctx || !oscA || !oscB || !filter) return;
    const [f1, f2] = chordsForMood(currentMood);
    const now = ctx.currentTime;
    oscA.frequency.setTargetAtTime(f1, now, 0.4);
    oscB.frequency.setTargetAtTime(f2, now, 0.4);
    filter.frequency.setTargetAtTime(/chaos|action|hype/i.test(currentMood) ? 680 : 420, now, 0.5);
    clearInterval(pulseTimer);
    const beatMs = Math.max(420, Math.min(2200, Math.round((60 / Math.max(55, Math.min(185, currentBpm))) * 2000)));
    pulseTimer = setInterval(pulseNote, beatMs);
  }

  function start(mood = currentMood, bpm = currentBpm) {
    currentMood = mood;
    currentBpm = bpm;
    const AudioCtor = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      || (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) {
      playing = true;
      return false;
    }
    try {
      if (!ctx) ctx = new AudioCtor();
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      if (!playing) {
        master = ctx.createGain();
        master.gain.value = 0.08;
        filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 440;
        oscA = ctx.createOscillator();
        oscB = ctx.createOscillator();
        oscA.type = 'sine';
        oscB.type = 'triangle';
        const gB = ctx.createGain();
        gB.gain.value = 0.35;
        oscA.connect(filter);
        oscB.connect(gB);
        gB.connect(filter);
        filter.connect(master);
        master.connect(ctx.destination);
        oscA.start();
        oscB.start();
        playing = true;
      }
      applyMood();
      return true;
    } catch {
      playing = false;
      return false;
    }
  }

  function stop() {
    playing = false;
    clearInterval(pulseTimer);
    pulseTimer = undefined;
    try { oscA?.stop(); oscA?.disconnect(); } catch { /* Ignore audio teardown errors. */ }
    try { oscB?.stop(); oscB?.disconnect(); } catch { /* Ignore audio teardown errors. */ }
    try { filter?.disconnect(); master?.disconnect(); } catch { /* Ignore audio teardown errors. */ }
    oscA = null; oscB = null; filter = null; master = null;
  }

  return {
    start,
    stop,
    isPlaying: () => playing,
    update(mood: string, bpm: number) {
      currentMood = mood;
      currentBpm = bpm;
      if (playing && ctx) applyMood();
    },
    destroy() {
      stop();
      if (ctx) { void ctx.close().catch(() => {}); ctx = null; }
    },
  };
}
