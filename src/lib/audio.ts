// Procedurally generated audio for the bowling game using Web Audio API
// No external audio files needed

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * duration;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playRollSound(): { stop: () => void } {
  const ctx = getAudioContext();
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 2);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(200, ctx.currentTime);
  filter.frequency.linearRampToValueAtTime(400, ctx.currentTime + 0.5);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.1);
  gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 1.0);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 2.0);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();

  return {
    stop: () => {
      try {
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
        noise.stop(ctx.currentTime + 0.15);
      } catch (_) { /* already stopped */ }
    }
  };
}

export function playPinHitSound(intensity: number = 1): void {
  const ctx = getAudioContext();

  // Impact noise burst
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.15);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 2000 + Math.random() * 1000;
  noiseFilter.Q.value = 1;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.3 * intensity, ctx.currentTime);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start();
  noise.stop(ctx.currentTime + 0.15);

  // Wooden resonance
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 600 + Math.random() * 400;
  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.15 * intensity, ctx.currentTime);
  oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.25);

  // Secondary click
  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.value = 1200 + Math.random() * 600;
  const osc2Gain = ctx.createGain();
  osc2Gain.gain.setValueAtTime(0.08 * intensity, ctx.currentTime + 0.01);
  osc2Gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
  osc2.connect(osc2Gain);
  osc2Gain.connect(ctx.destination);
  osc2.start();
  osc2.stop(ctx.currentTime + 0.15);
}

export function playStrikeSound(): void {
  const ctx = getAudioContext();

  // Fanfare chord
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.08);
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + i * 0.08 + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + i * 0.08);
    osc.stop(ctx.currentTime + 1.5);
  });

  // Shimmer noise
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 1.5);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 5000;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.05, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();
  noise.stop(ctx.currentTime + 1.5);
}

export function playVictoryMusic(): { stop: () => void } {
  const ctx = getAudioContext();
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.08;
  masterGain.connect(ctx.destination);

  // Celebratory melody
  const melody = [
    { freq: 523.25, start: 0, dur: 0.2 },    // C5
    { freq: 587.33, start: 0.2, dur: 0.2 },   // D5
    { freq: 659.25, start: 0.4, dur: 0.2 },   // E5
    { freq: 783.99, start: 0.6, dur: 0.4 },   // G5
    { freq: 659.25, start: 1.0, dur: 0.2 },   // E5
    { freq: 783.99, start: 1.2, dur: 0.6 },   // G5
    { freq: 1046.5, start: 1.8, dur: 0.8 },   // C6
    { freq: 783.99, start: 2.6, dur: 0.3 },   // G5
    { freq: 1046.5, start: 2.9, dur: 1.0 },   // C6
  ];

  const oscillators: OscillatorNode[] = [];

  melody.forEach(note => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = note.freq;
    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0, ctx.currentTime + note.start);
    noteGain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + note.start + 0.02);
    noteGain.gain.setValueAtTime(0.3, ctx.currentTime + note.start + note.dur * 0.5);
    noteGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + note.start + note.dur);
    osc.connect(noteGain);
    noteGain.connect(masterGain);
    osc.start(ctx.currentTime + note.start);
    osc.stop(ctx.currentTime + note.start + note.dur + 0.05);
    oscillators.push(osc);
  });

  // Pad chord underneath
  const padNotes = [261.63, 329.63, 392.0]; // C4 E4 G4
  padNotes.forEach(freq => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0, ctx.currentTime);
    padGain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.5);
    padGain.gain.setValueAtTime(0.15, ctx.currentTime + 3.0);
    padGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 4.0);
    osc.connect(padGain);
    padGain.connect(masterGain);
    osc.start();
    osc.stop(ctx.currentTime + 4.5);
    oscillators.push(osc);
  });

  return {
    stop: () => {
      oscillators.forEach(osc => {
        try { osc.stop(); } catch (_) { /* already stopped */ }
      });
    }
  };
}

export function playGutterSound(): void {
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(300, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.5);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.15, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.6);
}

export function playButtonClick(): void {
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 880;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.1);
}

export function playGameOverSound(): void {
  const ctx = getAudioContext();
  const notes = [392.0, 349.23, 329.63, 261.63]; // G4 F4 E4 C4
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.3);
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + i * 0.3 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.3 + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + i * 0.3);
    osc.stop(ctx.currentTime + i * 0.3 + 0.5);
  });
}
