
// Audio Synthesis Engine for Web Studio

// --- DRUM SYNTHESIS ---

export const playKick = (ctx: BaseAudioContext, destination: AudioNode, time: number) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(destination);

  osc.frequency.setValueAtTime(150, time);
  osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);

  gain.gain.setValueAtTime(1, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);

  osc.start(time);
  osc.stop(time + 0.5);
};

export const playSnare = (ctx: BaseAudioContext, destination: AudioNode, time: number) => {
  // 1. Noise part
  const bufferSize = ctx.sampleRate * 0.2; // 0.2 seconds
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'highpass';
  noiseFilter.frequency.value = 1000;
  const noiseGain = ctx.createGain();
  
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(destination);
  
  noiseGain.gain.setValueAtTime(1, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);
  noise.start(time);

  // 2. Tonal "pop" part
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  const oscGain = ctx.createGain();
  osc.connect(oscGain);
  oscGain.connect(destination);
  
  osc.frequency.setValueAtTime(250, time);
  oscGain.gain.setValueAtTime(0.5, time);
  oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
  
  osc.start(time);
  osc.stop(time + 0.2);
};

export const playHiHat = (ctx: BaseAudioContext, destination: AudioNode, time: number, open: boolean = false) => {
  // White noise
  const bufferSize = ctx.sampleRate * (open ? 0.3 : 0.1);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.value = 10000;

  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 7000;

  const gain = ctx.createGain();
  
  noise.connect(bandpass);
  bandpass.connect(highpass);
  highpass.connect(gain);
  gain.connect(destination);

  gain.gain.setValueAtTime(open ? 0.4 : 0.6, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + (open ? 0.25 : 0.05));

  noise.start(time);
};

// --- SYNTH SYNTHESIS ---

const getFrequency = (note: string): number => {
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const octave = parseInt(note.slice(-1));
  const key = note.slice(0, -1);
  const index = notes.indexOf(key);
  
  if (index === -1) return 0;
  
  // A4 = 440Hz. A4 is index 9 in octave 4.
  // Formula: f = 440 * (2 ^ ((n - 57) / 12)) where n is MIDI note number
  // C4 is note 60.
  const midi = index + (octave + 1) * 12;
  return 440 * Math.pow(2, (midi - 69) / 12);
};

export const playSynthNote = (ctx: BaseAudioContext, destination: AudioNode, note: string, time: number, duration: number) => {
  const freq = getFrequency(note);
  
  const osc1 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc1.frequency.value = freq;

  const osc2 = ctx.createOscillator();
  osc2.type = 'square';
  osc2.detune.value = 10; // detune for thickness
  osc2.frequency.value = freq;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(500, time);
  filter.frequency.linearRampToValueAtTime(3000, time + 0.1); // Filter sweep
  filter.frequency.exponentialRampToValueAtTime(500, time + duration - 0.1);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(0.15, time + 0.05); // Attack
  gain.gain.setValueAtTime(0.15, time + duration - 0.05); // Sustain
  gain.gain.linearRampToValueAtTime(0, time + duration); // Release

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(destination);

  osc1.start(time);
  osc2.start(time);
  osc1.stop(time + duration);
  osc2.stop(time + duration);
};

// --- FX SYNTHESIS ---

export const playRiser = (ctx: BaseAudioContext, destination: AudioNode, time: number) => {
    // 2-bar noise sweep up
    const duration = 4.0;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 5;
    filter.frequency.setValueAtTime(200, time);
    filter.frequency.exponentialRampToValueAtTime(10000, time + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.8, time + duration);
    gain.gain.linearRampToValueAtTime(0, time + duration + 0.1);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    
    noise.start(time);
    noise.stop(time + duration + 0.1);
};

export const playDownlifter = (ctx: BaseAudioContext, destination: AudioNode, time: number) => {
    // Noise sweep down
    const duration = 2.0;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(10000, time);
    filter.frequency.exponentialRampToValueAtTime(100, time + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    
    noise.start(time);
    noise.stop(time + duration);
};

export const playImpact = (ctx: BaseAudioContext, destination: AudioNode, time: number) => {
    // 1. Low Sine Drop
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(100, time);
    osc.frequency.exponentialRampToValueAtTime(30, time + 0.5);
    
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(1, time);
    oscGain.gain.exponentialRampToValueAtTime(0.01, time + 2.0);
    
    osc.connect(oscGain);
    oscGain.connect(destination);
    osc.start(time);
    osc.stop(time + 2.0);

    // 2. Noise Burst
    const bufferSize = ctx.sampleRate * 1.0;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2000;
    
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.8, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 1.0);
    
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(destination);
    noise.start(time);
    noise.stop(time + 1.0);
};

export const playGlitch = (ctx: BaseAudioContext, destination: AudioNode, time: number) => {
    const duration = 0.05 + Math.random() * 0.1;
    const osc = ctx.createOscillator();
    osc.type = Math.random() > 0.5 ? 'square' : 'sawtooth';
    osc.frequency.value = 200 + Math.random() * 2000;
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, time);
    gain.gain.linearRampToValueAtTime(0, time + duration);
    
    osc.connect(gain);
    gain.connect(destination);
    osc.start(time);
    osc.stop(time + duration);
};

// --- FX ---

export const createReverb = (ctx: BaseAudioContext): ConvolverNode => {
  const convolver = ctx.createConvolver();
  
  // Generate a synthetic impulse response (simple noise decay)
  const rate = ctx.sampleRate;
  const length = rate * 2.0; // 2 seconds reverb
  const decay = 2.0;
  const impulse = ctx.createBuffer(2, length, rate);
  const left = impulse.getChannelData(0);
  const right = impulse.getChannelData(1);

  for (let i = 0; i < length; i++) {
    const n = i / length;
    // This function creates a logarithmic decay
    const val = (Math.random() * 2 - 1) * Math.pow(1 - n, decay);
    left[i] = val;
    right[i] = val;
  }

  convolver.buffer = impulse;
  return convolver;
};

export const createDelay = (ctx: BaseAudioContext): DelayNode => {
  const delay = ctx.createDelay(5.0);
  delay.delayTime.value = 0.375; // Dotted 8th note roughly at 120bpm approx
  return delay;
};
