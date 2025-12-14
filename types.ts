
export enum AppStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  MASTERING = 'MASTERING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR',
  STUDIO = 'STUDIO',
  SPLITTER = 'SPLITTER'
}

export enum MasteringStyle {
  NEUTRAL = 'Neutral',
  WARM_TAPE = 'Warm Tape',
  BRIGHT_POP = 'Bright Pop',
  BASS_BOOST = 'Bass Boost',
  LO_FI = 'Lo-Fi Radio',
  CRISP_VOCAL = 'Crisp Vocal'
}

// Studio Types
export interface SequencerStep {
  kick: boolean;
  snare: boolean;
  hihat: boolean;
  openhat: boolean;
}

export interface PianoNote {
  note: string; // e.g., "C4", "D#4"
  startStep: number; // 0-15
  duration: number; // steps
}

export enum InstrumentType {
  KICK = 'KICK',
  SNARE = 'SNARE',
  HIHAT = 'HIHAT',
  OPENHAT = 'OPENHAT',
  SYNTH = 'SYNTH'
}

export interface RemixSettings {
    playbackRate: number;
    isReverse: boolean;
    distortion: number; // 0-100
    chopperRate: number; // Hz
    chopperDepth: number; // 0-1
}
