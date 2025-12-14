
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  PlayIcon, PauseIcon, StopIcon, SettingsIcon, 
  ReverseIcon, SplitIcon, MagicIcon,
  LeafIcon, DiamondIcon, CloudIcon, ExportIcon, DownloadIcon
} from './Icons.tsx';
import { 
  createReverb, playRiser, playDownlifter, playImpact, playGlitch
} from '../utils/audioSynthesis.ts';
import { decodeAudioData, bufferToWav } from '../utils/audioUtils.ts';

// --- UI COMPONENTS ---

// 1. ROTARY KNOB COMPONENT
interface KnobProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    onChange: (val: number) => void;
    color: string;
    unit?: string;
    displayValue?: string;
}

const Knob: React.FC<KnobProps> = ({ label, value, min, max, step, onChange, color, unit, displayValue }) => {
    const percentage = (value - min) / (max - min);
    const rotation = -135 + (percentage * 270);
    
    const colorMap: Record<string, string> = {
        blue: '#3b82f6',
        cyan: '#06b6d4',
        yellow: '#eab308',
        indigo: '#6366f1',
        green: '#22c55e',
        red: '#ef4444',
        purple: '#a855f7',
        pink: '#ec4899',
        teal: '#14b8a6',
        gold: '#d97706'
    };
    const activeColor = colorMap[color] || '#3b82f6';

    return (
        <div className="flex flex-col items-center group relative w-20">
            {/* Tooltip */}
            <div className="absolute -top-8 bg-gray-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity border border-gray-700 pointer-events-none whitespace-nowrap z-50 shadow-lg font-mono">
                {displayValue || (Math.round(value * 100) / 100)}{unit}
            </div>

            <div className="relative w-16 h-16 flex items-center justify-center">
                {/* Background Ring */}
                <svg className="w-full h-full transform rotate-90" viewBox="0 0 36 36">
                    <path
                        className="text-gray-800"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeDasharray="75, 100"
                        strokeDashoffset="-12.5"
                    />
                </svg>
                
                {/* Active Ring */}
                 <svg className="absolute top-0 left-0 w-full h-full transform rotate-90 drop-shadow-[0_0_5px_rgba(255,255,255,0.2)]" viewBox="0 0 36 36">
                    <path
                        style={{ stroke: activeColor, transition: 'stroke-dasharray 0.1s ease' }}
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        strokeWidth="3"
                        strokeDasharray={`${percentage * 75}, 100`}
                        strokeDashoffset="-12.5"
                    />
                </svg>

                {/* Knob Body */}
                <div 
                    className="absolute w-12 h-12 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 border border-gray-600 shadow-xl flex items-center justify-center cursor-ns-resize"
                    style={{ transform: `rotate(${rotation}deg)`, transition: 'transform 0.05s ease-out' }}
                >
                    <div className="w-1 h-3 bg-white rounded-full mb-6 shadow-[0_0_8px_currentColor]" style={{ color: activeColor }}></div>
                </div>

                {/* Interaction Layer */}
                <input 
                    type="range" min={min} max={max} step={step || 1}
                    value={value} onChange={(e) => onChange(parseFloat(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ns-resize z-20"
                    title={label}
                />
            </div>
            
            <div className="mt-2 text-center">
                <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-0.5">{label}</label>
            </div>
        </div>
    );
}

// 2. VERTICAL FADER COMPONENT
const Fader = ({ label, value, onChange, color }: { label: string, value: number, onChange: (v: number) => void, color: string }) => {
     const colorMap: Record<string, string> = {
        blue: 'bg-blue-500',
        green: 'bg-green-500',
        purple: 'bg-purple-500',
        yellow: 'bg-yellow-500'
    };
    const bgClass = colorMap[color] || 'bg-blue-500';

    return (
        <div className="flex flex-col items-center h-36 w-14 bg-[#111827] rounded-lg p-2 border border-gray-800 shadow-lg relative group">
             {/* LED Meter Background */}
             <div className="absolute top-3 bottom-8 w-1.5 bg-gray-900 rounded-full left-1/2 -translate-x-1/2 overflow-hidden flex flex-col justify-end gap-0.5 py-0.5 border border-gray-800">
                 {[...Array(10)].map((_, i) => (
                     <div key={i} className={`w-full h-[8%] rounded-[1px] ${i < value * 8 ? bgClass : 'bg-gray-800'} ${i < value * 8 ? 'opacity-100 shadow-[0_0_4px_currentColor]' : 'opacity-20'}`}></div>
                 ))}
             </div>

             {/* Fader Track */}
             <div className="relative w-full h-full mt-1 mb-6">
                <input 
                    type="range" min="0" max="1.2" step="0.01"
                    value={value} onChange={(e) => onChange(parseFloat(e.target.value))}
                    className="absolute -rotate-90 w-[100px] h-8 top-[40px] -left-[28px] opacity-0 cursor-pointer z-20"
                />
                
                {/* Physical Fader Handle */}
                <div 
                    className="absolute left-1/2 -translate-x-1/2 w-8 h-5 bg-gradient-to-b from-gray-600 to-gray-800 rounded shadow-[0_4px_6px_rgba(0,0,0,0.5)] border-t border-gray-500 pointer-events-none z-10 flex items-center justify-center"
                    style={{ bottom: `${(value / 1.2) * 100}%`, marginBottom: '-10px', transition: 'bottom 0.05s linear' }}
                >
                    <div className={`w-4 h-0.5 ${bgClass} opacity-90 shadow-[0_0_5px_currentColor]`}></div>
                </div>
             </div>

             <span className="text-[9px] font-bold text-gray-500 uppercase tracking-tighter absolute bottom-2 w-full text-center truncate px-1">{label}</span>
        </div>
    )
}

// --- MAIN COMPONENT ---

interface StudioDAWProps {
  originalFile: File | null;
  onBack: (remixUrl?: string) => void;
}

interface SongRegion {
    id: string;
    startTime: number; 
    endTime: number;
    settings: {
        playbackRate: number;
        isReverse: boolean;
        distortion: number;
        chopperRate: number;
        filterVal: number;
        wobbleRate: number;
        reverbAmt: number;
    }
}

interface GeneratedFX {
    type: 'RISER' | 'IMPACT' | 'DOWNLIFTER' | 'GLITCH';
    startTime: number;
}

const DEFAULT_SETTINGS = {
    playbackRate: 1.0,
    isReverse: false,
    distortion: 0,
    chopperRate: 0,
    filterVal: 0,
    wobbleRate: 0,
    reverbAmt: 0.2
};

const StudioDAW: React.FC<StudioDAWProps> = ({ originalFile, onBack }) => {
  // State
  const [bpm, setBpm] = useState(128);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [isAudioLoaded, setIsAudioLoaded] = useState(false);
  const [isGeneratingFX, setIsGeneratingFX] = useState(false);
  
  // Undo/Redo System
  const [regionsHistory, setRegionsHistory] = useState<SongRegion[][]>([[{ id: 'start', startTime: 0, endTime: Infinity, settings: { ...DEFAULT_SETTINGS } }]]);
  const [historyIndex, setHistoryIndex] = useState(0);
  
  // Computed property for current regions based on history
  const regions = regionsHistory[historyIndex];
  
  const [activeRegionIndex, setActiveRegionIndex] = useState(0);
  
  // Interactive Waveform State
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [snapToGrid, setSnapToGrid] = useState(true);

  const [generatedFX, setGeneratedFX] = useState<GeneratedFX[]>([]);

  // Mixer
  const [volBacking, setVolBacking] = useState(0.85);
  const [volFX, setVolFX] = useState(0.5);
  
  // Local Settings State (synced with regions)
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isReverse, setIsReverse] = useState(false);
  const [distortion, setDistortion] = useState(0); 
  const [chopperRate, setChopperRate] = useState(0); 
  const [filterVal, setFilterVal] = useState(0); 
  const [wobbleRate, setWobbleRate] = useState(0);
  const [reverbAmt, setReverbAmt] = useState(0.2);

  // Refs
  const ctxRef = useRef<AudioContext | null>(null);
  const timerIDRef = useRef<number | null>(null);
  const backingSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const backingBufferRef = useRef<AudioBuffer | null>(null);
  const reversedBufferRef = useRef<AudioBuffer | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);
  
  const masterGainRef = useRef<GainNode | null>(null);
  const backingGainRef = useRef<GainNode | null>(null);
  const fxGainRef = useRef<GainNode | null>(null);
  const reverbNodeRef = useRef<ConvolverNode | null>(null);
  const reverbGainRef = useRef<GainNode | null>(null);
  
  const distortionNodeRef = useRef<WaveShaperNode | null>(null);
  const chopperGainRef = useRef<GainNode | null>(null);
  const chopperLfoRef = useRef<OscillatorNode | null>(null);
  const djFilterNodeRef = useRef<BiquadFilterNode | null>(null);
  const wobbleFilterNodeRef = useRef<BiquadFilterNode | null>(null);
  const wobbleLfoRef = useRef<OscillatorNode | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Audio Logic
  const makeDistortionCurve = (amount: number) => {
    const k = typeof amount === 'number' ? amount : 50;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = i * 2 / n_samples - 1;
      curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
    }
    return curve;
  };

  const createReversedBuffer = (buffer: AudioBuffer, ctx: AudioContext): AudioBuffer => {
      const newBuffer = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
      for(let i=0; i < buffer.numberOfChannels; i++){
          const dest = newBuffer.getChannelData(i);
          const src = buffer.getChannelData(i);
          const temp = new Float32Array(src);
          temp.reverse();
          dest.set(temp);
      }
      return newBuffer;
  }

  // --- UNDO / REDO HELPERS ---
  const pushToHistory = (newRegions: SongRegion[]) => {
      const newHistory = regionsHistory.slice(0, historyIndex + 1);
      newHistory.push(newRegions);
      setRegionsHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
  };

  const undo = useCallback(() => {
      if (historyIndex > 0) {
          setHistoryIndex(prev => prev - 1);
      }
  }, [historyIndex]);

  const redo = useCallback(() => {
      if (historyIndex < regionsHistory.length - 1) {
          setHistoryIndex(prev => prev + 1);
      }
  }, [historyIndex, regionsHistory.length]);

  // Keyboard Shortcuts
  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          // Ignore if typing in inputs
          if (e.target instanceof HTMLInputElement) return;

          if (e.code === 'Space') {
              e.preventDefault();
              isPlaying ? handleStop() : handlePlay();
          }
          if (e.key.toLowerCase() === 's') {
              handleSplit();
          }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
              e.preventDefault();
              if (e.shiftKey) redo(); else undo();
          }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, undo, redo, regions]);

  useEffect(() => {
    const initAudio = async () => {
      const CtxClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new CtxClass();
      ctxRef.current = ctx;

      masterGainRef.current = ctx.createGain();
      backingGainRef.current = ctx.createGain();
      fxGainRef.current = ctx.createGain();
      reverbGainRef.current = ctx.createGain();
      reverbNodeRef.current = createReverb(ctx);
      
      distortionNodeRef.current = ctx.createWaveShaper();
      distortionNodeRef.current.curve = makeDistortionCurve(0);
      distortionNodeRef.current.oversample = '4x';
      chopperGainRef.current = ctx.createGain();
      djFilterNodeRef.current = ctx.createBiquadFilter();
      djFilterNodeRef.current.type = 'peaking';
      wobbleFilterNodeRef.current = ctx.createBiquadFilter();
      wobbleFilterNodeRef.current.type = 'lowpass';
      wobbleFilterNodeRef.current.frequency.value = 20000;

      chopperGainRef.current.connect(wobbleFilterNodeRef.current);
      wobbleFilterNodeRef.current.connect(djFilterNodeRef.current);
      djFilterNodeRef.current.connect(distortionNodeRef.current);
      distortionNodeRef.current.connect(backingGainRef.current);
      
      backingGainRef.current.connect(masterGainRef.current);
      fxGainRef.current.connect(masterGainRef.current);
      fxGainRef.current.connect(reverbGainRef.current);
      
      reverbGainRef.current.connect(reverbNodeRef.current);
      reverbNodeRef.current.connect(masterGainRef.current);
      masterGainRef.current.connect(ctx.destination);

      if (originalFile) {
        try {
            const buffer = await decodeAudioData(originalFile);
            backingBufferRef.current = buffer;
            reversedBufferRef.current = createReversedBuffer(buffer, ctx);
            
            // Update initial region end time
            const updated = [...regions];
            updated[0].endTime = buffer.duration;
            // Hacky initial update without history push to set duration
            setRegionsHistory([[...updated]]);
            
            setIsAudioLoaded(true);
        } catch (e) { console.error(e); }
      }
    };
    initAudio();
    return () => {
      if (ctxRef.current) ctxRef.current.close();
      if (timerIDRef.current) clearTimeout(timerIDRef.current);
    };
  }, [originalFile]);

  useEffect(() => {
      const region = regions[activeRegionIndex];
      if (region) {
          setPlaybackRate(region.settings.playbackRate);
          setIsReverse(region.settings.isReverse);
          setDistortion(region.settings.distortion);
          setChopperRate(region.settings.chopperRate);
          setFilterVal(region.settings.filterVal);
          setWobbleRate(region.settings.wobbleRate);
          setReverbAmt(region.settings.reverbAmt);
      }
  }, [activeRegionIndex, regions]);

  const updateActiveRegionSettings = (updates: Partial<typeof DEFAULT_SETTINGS>) => {
      const newRegions = [...regions];
      newRegions[activeRegionIndex] = {
          ...newRegions[activeRegionIndex],
          settings: { ...newRegions[activeRegionIndex].settings, ...updates }
      };
      pushToHistory(newRegions);
  };

  useEffect(() => {
    const t = ctxRef.current?.currentTime || 0;
    // Smoother transitions
    const rampTime = 0.1;

    if(backingGainRef.current) backingGainRef.current.gain.setTargetAtTime(volBacking, t, rampTime);
    if(fxGainRef.current) fxGainRef.current.gain.setTargetAtTime(volFX, t, rampTime);
    if(reverbGainRef.current) reverbGainRef.current.gain.setTargetAtTime(reverbAmt, t, rampTime);

    if(distortionNodeRef.current) distortionNodeRef.current.curve = makeDistortionCurve(distortion > 0 ? distortion : 0);
    
    if (djFilterNodeRef.current) {
        if (filterVal < -5) {
            djFilterNodeRef.current.type = 'lowpass';
            const normalized = (filterVal + 100) / 100;
            const freq = Math.max(100, 20000 * Math.pow(normalized, 3));
            djFilterNodeRef.current.frequency.setTargetAtTime(freq, t, 0.2); // Slower filter sweep
            djFilterNodeRef.current.Q.value = 1;
        } else if (filterVal > 5) {
            djFilterNodeRef.current.type = 'highpass';
            const normalized = filterVal / 100;
            const freq = Math.max(0, 10000 * Math.pow(normalized, 2));
            djFilterNodeRef.current.frequency.setTargetAtTime(freq, t, 0.2);
            djFilterNodeRef.current.Q.value = 1;
        } else {
            djFilterNodeRef.current.type = 'peaking';
            djFilterNodeRef.current.frequency.setTargetAtTime(1000, t, 0.2);
            djFilterNodeRef.current.gain.value = 0;
        }
    }
    if(backingSourceRef.current) backingSourceRef.current.playbackRate.setTargetAtTime(playbackRate, t, 0.2);
  }, [volBacking, volFX, reverbAmt, playbackRate, distortion, filterVal]);

  useEffect(() => {
     if(!ctxRef.current || !chopperGainRef.current) return;
     if (chopperLfoRef.current) { try { chopperLfoRef.current.stop(); } catch(e){} chopperLfoRef.current.disconnect(); }
     if (chopperRate > 0) {
         const t = ctxRef.current.currentTime;
         const lfo = ctxRef.current.createOscillator();
         lfo.type = 'square';
         lfo.frequency.setValueAtTime(chopperRate, t);
         lfo.connect(chopperGainRef.current.gain);
         lfo.start(t);
         chopperLfoRef.current = lfo;
     } else {
         chopperGainRef.current.gain.cancelScheduledValues(0);
         chopperGainRef.current.gain.value = 1;
     }
  }, [chopperRate]);
  
  useEffect(() => {
     if(!ctxRef.current || !wobbleFilterNodeRef.current) return;
     if (wobbleLfoRef.current) { try { wobbleLfoRef.current.stop(); } catch(e){} wobbleLfoRef.current.disconnect(); }
     if (wobbleRate > 0) {
         const t = ctxRef.current.currentTime;
         wobbleFilterNodeRef.current.type = 'lowpass';
         wobbleFilterNodeRef.current.Q.value = 5;
         const lfo = ctxRef.current.createOscillator();
         lfo.type = 'sine';
         lfo.frequency.setValueAtTime(wobbleRate, t);
         const lfoGain = ctxRef.current.createGain();
         lfoGain.gain.value = 1000;
         lfo.connect(lfoGain);
         lfoGain.connect(wobbleFilterNodeRef.current.frequency);
         wobbleFilterNodeRef.current.frequency.setValueAtTime(1500, t);
         lfo.start(t);
         wobbleLfoRef.current = lfo;
     } else {
         wobbleFilterNodeRef.current.type = 'lowpass';
         wobbleFilterNodeRef.current.frequency.cancelScheduledValues(0);
         wobbleFilterNodeRef.current.frequency.value = 20000;
         wobbleFilterNodeRef.current.Q.value = 0;
     }
  }, [wobbleRate]);

  // --- WAVEFORM DRAWING V2 ---
  useEffect(() => {
      if (isAudioLoaded && backingBufferRef.current && canvasRef.current) {
          drawWaveform(backingBufferRef.current, canvasRef.current);
      }
  }, [isAudioLoaded, regions, generatedFX, hoverTime, bpm]);

  const drawWaveform = (buffer: AudioBuffer, canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const width = canvas.width;
      const height = canvas.height;
      const data = buffer.getChannelData(0); 
      const step = Math.ceil(data.length / width);
      const amp = height / 2;

      ctx.clearRect(0, 0, width, height);
      
      // 1. Beat Grid
      const secondsPerBeat = 60 / bpm;
      const totalBeats = buffer.duration / secondsPerBeat;
      const pixelsPerBeat = width / totalBeats;

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < totalBeats; i++) {
          const x = i * pixelsPerBeat;
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
      }
      ctx.stroke();

      // 2. Waveform
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#3b82f6';
      
      // Draw using simple bars for better performance and "Pro" look
      ctx.beginPath();
      for (let i = 0; i < width; i+=2) { // Skip pixels for style
          let min = 1.0;
          let max = -1.0;
          for (let j = 0; j < step; j++) {
              const datum = data[(i * step) + j];
              if (datum < min) min = datum;
              if (datum > max) max = datum;
          }
          // Highlight active region area
          const time = (i / width) * buffer.duration;
          const isActive = regions[activeRegionIndex] && time >= regions[activeRegionIndex].startTime && time < regions[activeRegionIndex].endTime;
          
          if (isActive) {
             ctx.fillStyle = '#60a5fa'; // Brighter blue
          } else {
             ctx.fillStyle = '#1e3a8a'; // Dark blue
          }

          const h = Math.max(2, (max - min) * amp);
          ctx.fillRect(i, (height - h) / 2, 1.5, h);
      }
      
      // 3. Split Lines
      ctx.strokeStyle = '#ec4899'; // Pink
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      regions.forEach((region, index) => {
          if (index > 0) {
              const percent = region.startTime / buffer.duration;
              const x = percent * width;
              ctx.moveTo(x, 0);
              ctx.lineTo(x, height);
              
              // Split Label
              ctx.save();
              ctx.fillStyle = '#ec4899';
              ctx.font = '10px monospace';
              ctx.translate(x + 5, 12);
              ctx.fillText('SPLIT', 0, 0);
              ctx.restore();
          }
      });
      ctx.stroke();
      ctx.setLineDash([]);
      
      // 4. Hover Cut Indicator
      if (hoverTime !== null) {
          const x = (hoverTime / buffer.duration) * width;
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();

          // Scissor Icon
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(x, 10, 3, 0, Math.PI * 2);
          ctx.fill();
      }

      // 5. FX Markers
      generatedFX.forEach(fx => {
          const percent = fx.startTime / buffer.duration;
          const x = percent * width;
          ctx.fillStyle = fx.type === 'RISER' ? '#fbbf24' : fx.type === 'IMPACT' ? '#ef4444' : '#a855f7';
          ctx.beginPath();
          ctx.arc(x, height - 10, 3, 0, Math.PI * 2);
          ctx.fill();
      });
  };

  const analyzeAndGenerateFX = async () => {
      if (!backingBufferRef.current) return;
      setIsGeneratingFX(true);
      
      // 1. Analyze Energy to find Transitions
      const buffer = backingBufferRef.current;
      const data = buffer.getChannelData(0);
      const chunkSize = 44100; // 1 second chunks
      const energies = [];
      
      for(let i=0; i < data.length; i+=chunkSize) {
          let sum = 0;
          for(let j=0; j < chunkSize && (i+j) < data.length; j++) {
              sum += data[i+j] * data[i+j];
          }
          energies.push(Math.sqrt(sum / chunkSize));
      }
      
      const newFX: GeneratedFX[] = [];
      
      // Simple algorithm: Find big jumps in energy
      for(let i=1; i < energies.length - 1; i++) {
          const diff = energies[i+1] - energies[i];
          const time = i * 1.0; // 1 second chunks
          
          // Drop / Impact Detection (Sudden loud spike)
          if (diff > 0.05 && energies[i+1] > 0.1) {
              // Add Riser BEFORE the drop
              if (time > 2) newFX.push({ type: 'RISER', startTime: time - 2 });
              // Add Impact AT the drop
              newFX.push({ type: 'IMPACT', startTime: time });
          }
          
          // Breakdown Detection (Sudden drop)
          if (diff < -0.05) {
               newFX.push({ type: 'DOWNLIFTER', startTime: time });
          }
      }
      
      // Add random Glitches in low energy parts
      for(let i=0; i < energies.length; i++) {
          if (energies[i] < 0.05 && Math.random() > 0.8) {
              newFX.push({ type: 'GLITCH', startTime: i * 1.0 });
          }
      }
      
      setGeneratedFX(newFX);
      setIsGeneratingFX(false);
  };

  // --- MOUSE HANDLERS FOR WAVEFORM ---
  const getSnappedTime = (offsetX: number, width: number, duration: number) => {
      const rawTime = (offsetX / width) * duration;
      if (!snapToGrid) return rawTime;
      
      const secondsPerBeat = 60 / bpm;
      // Snap to 1/4 beats
      const gridSize = secondsPerBeat / 4; 
      return Math.round(rawTime / gridSize) * gridSize;
  };

  const handleWaveformMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!backingBufferRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const time = getSnappedTime(x, rect.width, backingBufferRef.current.duration);
      
      setHoverTime(time);

      if (isScrubbing) {
          handleStop();
          pauseTimeRef.current = time;
          if (playheadRef.current) playheadRef.current.style.left = `${(time / backingBufferRef.current.duration) * 100}%`;
          const rIdx = regions.findIndex(r => time >= r.startTime && time < r.endTime);
          if (rIdx !== -1) setActiveRegionIndex(rIdx);
          // Optional: Live scrubbing audio (complex, skipped for stability)
      }
  };

  const handleWaveformMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
      setIsScrubbing(true);
      handleWaveformMouseMove(e); // Set initial position
  };

  const handleWaveformMouseUp = () => {
      if (isScrubbing && hoverTime !== null) {
          handlePlay(hoverTime);
      }
      setIsScrubbing(false);
  };
  
  const handleWaveformLeave = () => {
      setIsScrubbing(false);
      setHoverTime(null);
  }

  useEffect(() => {
      let rAF: number;
      const updateUI = () => {
          if (isPlaying && ctxRef.current && backingBufferRef.current && playheadRef.current) {
              const currentTime = ctxRef.current.currentTime - startTimeRef.current + pauseTimeRef.current;
              const duration = backingBufferRef.current.duration;
              const percent = (currentTime % duration) / duration;
              playheadRef.current.style.left = `${percent * 100}%`;
              const rIdx = regions.findIndex(r => currentTime >= r.startTime && currentTime < r.endTime);
              if (rIdx !== -1 && rIdx !== activeRegionIndex) setActiveRegionIndex(rIdx);
              rAF = requestAnimationFrame(updateUI);
          }
      };
      if (isPlaying) { rAF = requestAnimationFrame(updateUI); }
      return () => cancelAnimationFrame(rAF);
  }, [isPlaying, activeRegionIndex, regions]);
  
  const scheduleFX = () => {
      if (!ctxRef.current || !fxGainRef.current) return;
      const now = ctxRef.current.currentTime;
      const relativeTime = now - startTimeRef.current + pauseTimeRef.current;
      const lookahead = 0.5; // Look ahead 500ms
      
      generatedFX.forEach(fx => {
          if (fx.startTime >= relativeTime && fx.startTime < relativeTime + lookahead) {
              // Calculate exact AudioContext time to trigger
              const triggerTime = now + (fx.startTime - relativeTime);
              
              if (fx.type === 'RISER') playRiser(ctxRef.current!, fxGainRef.current!, triggerTime);
              if (fx.type === 'DOWNLIFTER') playDownlifter(ctxRef.current!, fxGainRef.current!, triggerTime);
              if (fx.type === 'IMPACT') playImpact(ctxRef.current!, fxGainRef.current!, triggerTime);
              if (fx.type === 'GLITCH') playGlitch(ctxRef.current!, fxGainRef.current!, triggerTime);
          }
      });
  }

  const scheduler = () => {
    // Schedule Smart FX
    scheduleFX();
    timerIDRef.current = window.setTimeout(scheduler, 25);
  };

  const handlePlay = (startOffset?: number) => {
    if (!ctxRef.current || !backingBufferRef.current) return;
    if (ctxRef.current.state === 'suspended') ctxRef.current.resume();
    if (isPlaying && startOffset === undefined) { handleStop(); return; }
    if (backingSourceRef.current) { try { backingSourceRef.current.stop(); } catch(e) {} }
    if (timerIDRef.current) window.clearTimeout(timerIDRef.current);

    setIsPlaying(true);
    const offset = startOffset !== undefined ? startOffset : pauseTimeRef.current;
    const now = ctxRef.current.currentTime;
    startTimeRef.current = now;

    const bufferToPlay = isReverse ? reversedBufferRef.current : backingBufferRef.current;
    if (bufferToPlay && chopperGainRef.current) {
        const source = ctxRef.current.createBufferSource();
        source.buffer = bufferToPlay;
        source.connect(chopperGainRef.current);
        source.loop = false;
        source.start(now, offset);
        backingSourceRef.current = source;
    }
    scheduler();
  };

  const handleStop = () => {
    setIsPlaying(false);
    if (timerIDRef.current) window.clearTimeout(timerIDRef.current);
    if (backingSourceRef.current) { try { backingSourceRef.current.stop(); } catch(e) {} backingSourceRef.current = null; }
    if (ctxRef.current && startTimeRef.current) {
       pauseTimeRef.current = (ctxRef.current.currentTime - startTimeRef.current) + pauseTimeRef.current;
    }
  };

  const handleSplit = () => {
      if (!backingBufferRef.current) return;
      const currentPos = hoverTime !== null ? hoverTime : pauseTimeRef.current; // Split at hover if active, else playhead
      
      // Ensure we don't split at 0 or end
      if (currentPos <= 0.1 || currentPos >= backingBufferRef.current.duration - 0.1) return;

      const regionIndex = regions.findIndex(r => currentPos > r.startTime && currentPos < r.endTime);
      if (regionIndex !== -1) {
          const oldRegion = regions[regionIndex];
          const newRegion: SongRegion = {
              id: `split-${Date.now()}`,
              startTime: currentPos,
              endTime: oldRegion.endTime,
              settings: { ...oldRegion.settings }
          };
          const updatedOldRegion = { ...oldRegion, endTime: currentPos };
          
          const newRegions = [...regions];
          newRegions[regionIndex] = updatedOldRegion;
          newRegions.splice(regionIndex + 1, 0, newRegion);
          
          pushToHistory(newRegions);
          setActiveRegionIndex(regionIndex + 1);
      }
  };

  const renderOfflineBlob = async (): Promise<Blob | null> => {
        if (!backingBufferRef.current) return null;
        const originalDuration = backingBufferRef.current.duration;
        const totalSamples = Math.ceil(originalDuration * backingBufferRef.current.sampleRate);
        const offlineCtx = new OfflineAudioContext(2, totalSamples, backingBufferRef.current.sampleRate);

        const masterGain = offlineCtx.createGain(); masterGain.connect(offlineCtx.destination);
        const backingGain = offlineCtx.createGain(); backingGain.gain.value = volBacking;
        const fxGain = offlineCtx.createGain(); fxGain.gain.value = volFX;
        const reverbNode = createReverb(offlineCtx);
        const reverbGain = offlineCtx.createGain();
        
        fxGain.connect(masterGain); fxGain.connect(reverbGain);
        reverbGain.connect(reverbNode); reverbNode.connect(masterGain);

        const distortionNode = offlineCtx.createWaveShaper();
        distortionNode.oversample = '4x';
        const chopperGain = offlineCtx.createGain();
        const wobbleFilter = offlineCtx.createBiquadFilter();
        const djFilter = offlineCtx.createBiquadFilter();
        
        chopperGain.connect(wobbleFilter);
        wobbleFilter.connect(djFilter);
        djFilter.connect(distortionNode);
        distortionNode.connect(backingGain);
        backingGain.connect(masterGain);

        let cursor = 0;
        for (const region of regions) {
            const regionDuration = region.endTime === Infinity ? (originalDuration - region.startTime) : (region.endTime - region.startTime);
            if (regionDuration <= 0) continue;
            
            // Create buffer source
            const source = offlineCtx.createBufferSource();
            const buffer = region.settings.isReverse ? createReversedBuffer(backingBufferRef.current, offlineCtx as any) : backingBufferRef.current;
            source.buffer = buffer;
            source.playbackRate.value = region.settings.playbackRate;
            
            // Per-region Envelope Gain (De-clicking)
            const regionGain = offlineCtx.createGain();
            
            // Fade In/Out logic to prevent clicks on cuts
            const fadeTime = 0.01; // 10ms fade
            regionGain.gain.setValueAtTime(0, cursor);
            regionGain.gain.linearRampToValueAtTime(1, cursor + fadeTime);
            
            const actualDuration = regionDuration / region.settings.playbackRate;
            const endAt = cursor + actualDuration;
            
            regionGain.gain.setValueAtTime(1, endAt - fadeTime);
            regionGain.gain.linearRampToValueAtTime(0, endAt);

            const rDist = offlineCtx.createWaveShaper();
            if (region.settings.distortion > 0) rDist.curve = makeDistortionCurve(region.settings.distortion);
            
            const rFilter = offlineCtx.createBiquadFilter();
             if (region.settings.filterVal < -5) {
                rFilter.type = 'lowpass';
                const n = (region.settings.filterVal + 100) / 100;
                rFilter.frequency.value = Math.max(100, 20000 * Math.pow(n, 3));
            } else if (region.settings.filterVal > 5) {
                rFilter.type = 'highpass';
                const n = region.settings.filterVal / 100;
                rFilter.frequency.value = Math.max(0, 10000 * Math.pow(n, 2));
            } else {
                 rFilter.type = 'peaking';
                 rFilter.gain.value = 0;
            }

            source.connect(rFilter);
            rFilter.connect(rDist);
            rDist.connect(regionGain);
            regionGain.connect(backingGain); 

            source.start(cursor, region.startTime, regionDuration);
            cursor += actualDuration;
        }

        generatedFX.forEach(fx => {
            if (fx.type === 'RISER') playRiser(offlineCtx, fxGain, fx.startTime);
            if (fx.type === 'DOWNLIFTER') playDownlifter(offlineCtx, fxGain, fx.startTime);
            if (fx.type === 'IMPACT') playImpact(offlineCtx, fxGain, fx.startTime);
            if (fx.type === 'GLITCH') playGlitch(offlineCtx, fxGain, fx.startTime);
        });

        const renderedBuffer = await offlineCtx.startRendering();
        return bufferToWav(renderedBuffer);
  }

  const handleSaveAndExit = async () => {
    handleStop();
    setIsRendering(true);
    try {
        const wavBlob = await renderOfflineBlob();
        if (wavBlob) {
            const remixUrl = URL.createObjectURL(wavBlob);
            onBack(remixUrl);
        } else {
            onBack();
        }
    } catch (e) { console.error(e); onBack(); } finally { setIsRendering(false); }
  };

  const handleDirectDownload = async () => {
      handleStop();
      setIsRendering(true);
      try {
          const wavBlob = await renderOfflineBlob();
          if (wavBlob) {
              const url = URL.createObjectURL(wavBlob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'my_remix.wav';
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
          }
      } catch(e) { console.error(e); } finally { setIsRendering(false); }
  }

  const applyRemixPreset = (type: 'NIGHTCORE' | 'SLOWED' | 'GLITCH' | 'UNDERWATER' | 'RADIO' | 'DEMON' | 'ETHEREAL' | 'LUXURY' | 'NATURE') => {
      const settings = { ...regions[activeRegionIndex].settings };
      settings.playbackRate = 1.0; settings.isReverse = false; settings.chopperRate = 0; 
      settings.distortion = 0; settings.filterVal = 0; settings.wobbleRate = 0; settings.reverbAmt = 0.2;

      if (type === 'NIGHTCORE') { settings.playbackRate = 1.3; settings.reverbAmt = 0; } 
      else if (type === 'SLOWED') { settings.playbackRate = 0.85; settings.reverbAmt = 0.6; } 
      else if (type === 'GLITCH') { settings.chopperRate = 8; settings.distortion = 40; } 
      else if (type === 'UNDERWATER') { settings.filterVal = -70; settings.reverbAmt = 0.5; } 
      else if (type === 'RADIO') { settings.filterVal = 60; settings.distortion = 15; settings.reverbAmt = 0; } 
      else if (type === 'DEMON') { settings.playbackRate = 0.7; settings.distortion = 20; settings.reverbAmt = 0.7; }
      else if (type === 'ETHEREAL') { settings.playbackRate = 0.95; settings.reverbAmt = 0.8; settings.filterVal = 10; }
      else if (type === 'LUXURY') { settings.reverbAmt = 0.4; settings.filterVal = -10; settings.wobbleRate = 0.2; }
      else if (type === 'NATURE') { settings.playbackRate = 0.8; settings.reverbAmt = 0.9; settings.filterVal = -20; }
      
      updateActiveRegionSettings(settings);
  };

  return (
    <div className="w-full h-full fixed inset-0 bg-[#0f172a] z-50 flex flex-col overflow-hidden font-sans text-gray-200 selection:bg-pink-500 selection:text-white">
      {/* Background Decor */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20" 
           style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #1e293b 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
      <div className="absolute inset-0 z-0 pointer-events-none opacity-5 bg-gradient-to-br from-blue-900 to-purple-900"></div>

      {/* TOP BAR */}
      <div className="bg-[#1e293b]/90 backdrop-blur border-b border-gray-700 p-3 flex justify-between items-center shadow-2xl z-20 shrink-0 relative">
         <div className="flex items-center space-x-6">
            <div className="flex items-center group cursor-pointer">
               <div className="p-1.5 bg-gradient-to-br from-pink-500 to-purple-600 rounded-lg mr-3 shadow-lg group-hover:shadow-pink-500/50 transition-all">
                  <SettingsIcon className="w-5 h-5 text-white" />
               </div>
               <h1 className="text-xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-pink-400 uppercase" style={{ textShadow: '0 0 10px rgba(59,130,246,0.3)' }}>
                   Remix Studio
               </h1>
            </div>
            
            <div className="h-8 w-px bg-gray-700/50"></div>

            <div className="flex items-center space-x-3 bg-black/40 p-1.5 rounded-full border border-white/5">
               <button onClick={() => handlePlay()} className={`p-2 rounded-full transition-all transform hover:scale-110 active:scale-95 ${isPlaying ? 'bg-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.6)] text-black' : 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.6)] text-black'}`}>
                  {isPlaying ? <PauseIcon className="w-5 h-5"/> : <PlayIcon className="w-5 h-5"/>}
               </button>
               <button onClick={handleStop} className="p-2 bg-gray-700 hover:bg-red-500 rounded-full transition-all hover:shadow-[0_0_15px_rgba(239,68,68,0.6)] group">
                  <StopIcon className="w-5 h-5 text-gray-300 group-hover:text-white"/>
               </button>
            </div>

            <div className="flex items-center space-x-2 bg-black/40 px-3 py-1.5 rounded-lg border border-gray-700 shadow-inner">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">BPM</span>
                <input 
                  type="number" 
                  value={bpm} 
                  onChange={(e) => setBpm(Number(e.target.value))}
                  className="w-10 bg-transparent text-center font-mono text-cyan-400 font-bold focus:outline-none"
                />
            </div>

             {/* Undo / Redo */}
            <div className="flex items-center space-x-1">
                 <button onClick={undo} disabled={historyIndex === 0} className="p-2 rounded hover:bg-gray-700 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed">
                     <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                 </button>
                 <button onClick={redo} disabled={historyIndex === regionsHistory.length - 1} className="p-2 rounded hover:bg-gray-700 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed">
                     <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" /></svg>
                 </button>
            </div>
         </div>

         <div className="flex items-center space-x-3">
             <button 
                onClick={analyzeAndGenerateFX}
                disabled={isGeneratingFX}
                className="flex items-center bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white px-3 py-1.5 rounded text-xs font-bold border border-yellow-500/30 shadow-lg shadow-yellow-500/20 transition-all active:scale-95 mr-2"
            >
                {isGeneratingFX ? <span className="animate-pulse">SCANNING...</span> : <><MagicIcon className="w-4 h-4 mr-2"/> AUTO FX</>}
            </button>
            
             <button 
                onClick={handleSplit}
                className="flex items-center bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white px-3 py-1.5 rounded text-xs font-bold border border-gray-600 shadow-sm transition-all active:scale-95"
                title="Shortcut: S"
            >
                <SplitIcon className="w-4 h-4 mr-2 text-pink-500"/> SPLIT
            </button>

            <div className="flex items-center gap-2">
                <button
                    onClick={handleDirectDownload}
                    disabled={isRendering}
                    className="flex items-center bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-l-lg font-bold border-r border-gray-600 transition-colors"
                    title="Download WAV Now"
                >
                    <DownloadIcon className="w-4 h-4 mr-2"/> WAV
                </button>
                <button 
                    onClick={handleSaveAndExit}
                    disabled={isRendering}
                    className="flex items-center bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-5 py-2 rounded-r-lg font-bold shadow-lg shadow-green-500/20 transition-all transform hover:-translate-y-0.5"
                >
                    {isRendering ? <span className="animate-pulse">RENDERING...</span> : <><ExportIcon className="w-4 h-4 mr-2"/> TO MASTERING</>}
                </button>
            </div>
         </div>
      </div>

      {/* TIMELINE & WAVEFORM */}
      <div className="relative bg-[#0b0f19] h-32 border-b border-gray-800 shrink-0 group shadow-inner z-10 overflow-hidden select-none">
         {!isAudioLoaded && <div className="absolute inset-0 flex items-center justify-center text-cyan-500/50 font-mono text-sm animate-pulse">LOADING WAVE DATA...</div>}
         
         {/* Snapping Toggle */}
         <button 
            onClick={() => setSnapToGrid(!snapToGrid)}
            className={`absolute top-2 right-2 z-40 p-1.5 rounded text-[10px] font-bold uppercase tracking-wider border transition-all ${snapToGrid ? 'bg-blue-600 border-blue-400 text-white shadow-[0_0_10px_blue]' : 'bg-gray-800 border-gray-600 text-gray-500'}`}
         >
             SNAP: {snapToGrid ? 'ON' : 'OFF'}
         </button>

         <div 
            ref={containerRef}
            onMouseDown={handleWaveformMouseDown}
            onMouseMove={handleWaveformMouseMove}
            onMouseUp={handleWaveformMouseUp}
            onMouseLeave={handleWaveformLeave}
            className={`w-full h-full relative ${isScrubbing ? 'cursor-grabbing' : 'cursor-crosshair'}`}
         >
             <canvas ref={canvasRef} width={1200} height={128} className="w-full h-full block opacity-90 pointer-events-none"/>
             
             {/* Playhead */}
             <div 
                ref={playheadRef}
                className="absolute top-0 bottom-0 w-px bg-white shadow-[0_0_15px_white] pointer-events-none z-30 transition-none"
                style={{ left: '0%' }}
             >
                 <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-white -ml-[5.5px]"></div>
             </div>
         </div>
      </div>

      {/* MAIN WORKSPACE */}
      <div className="flex-grow flex flex-col min-h-0 relative z-0">
          <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-b from-[#0f172a] to-[#0b0f19] relative overflow-hidden">
              <div className="absolute inset-0 opacity-10 pointer-events-none">
                  <svg width="100%" height="100%">
                      <path d="M0 50 H 200 L 250 100 H 1000" stroke="cyan" strokeWidth="2" fill="none"/>
                      <path d="M100 0 V 150 L 150 200 V 500" stroke="magenta" strokeWidth="2" fill="none"/>
                  </svg>
              </div>

              <div className="relative z-10 w-full max-w-6xl flex flex-col items-center">
                  <div className="text-center mb-8">
                        <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 mb-2 uppercase drop-shadow-lg" style={{ fontFamily: 'system-ui' }}>
                            Remix Console
                        </h2>
                        <div className="flex items-center justify-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                            <p className="text-gray-400 text-xs font-mono uppercase tracking-widest">
                                Targeting: <span className="text-white font-bold">Region {activeRegionIndex + 1}</span>
                            </p>
                        </div>
                  </div>

                  {/* QUICK PRESETS ROW */}
                  <div className="flex flex-wrap justify-center gap-4 mb-10 w-full">
                      {[
                          { id: 'NIGHTCORE', label: 'Nightcore', color: 'pink' },
                          { id: 'SLOWED', label: 'Slowed', color: 'purple' },
                          { id: 'GLITCH', label: 'Glitch', color: 'green' },
                          { id: 'UNDERWATER', label: 'Underwater', color: 'blue' },
                          { id: 'RADIO', label: 'Radio', color: 'yellow' },
                          { id: 'DEMON', label: 'Demon', color: 'red' },
                          { id: 'ETHEREAL', label: 'Ethereal', color: 'teal', icon: <CloudIcon className="w-3 h-3 mr-1"/> },
                          { id: 'LUXURY', label: 'Luxury', color: 'gold', icon: <DiamondIcon className="w-3 h-3 mr-1"/> },
                          { id: 'NATURE', label: 'Nature', color: 'green', icon: <LeafIcon className="w-3 h-3 mr-1"/> }
                      ].map(p => (
                          <button 
                            key={p.id}
                            onClick={() => applyRemixPreset(p.id as any)}
                            className={`
                                px-5 py-3 bg-gray-800/50 border border-gray-600/50 rounded-lg text-sm font-bold text-gray-300
                                hover:bg-gray-700 hover:text-white hover:border-${p.color}-500 hover:shadow-[0_0_15px_rgba(var(--color-${p.color}-500),0.3)]
                                transition-all uppercase tracking-wider backdrop-blur-sm flex items-center
                            `}
                          >
                              {p.icon} {p.label}
                          </button>
                      ))}
                  </div>

                  {/* KNOB RACK */}
                  <div className="bg-[#151e2e]/80 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-gray-700/50 w-full relative overflow-hidden">
                      <div className="absolute top-4 left-4 w-3 h-3 rounded-full bg-gray-600 shadow-inner flex items-center justify-center"><div className="w-1.5 h-0.5 bg-gray-800 transform -rotate-45"></div></div>
                      <div className="absolute top-4 right-4 w-3 h-3 rounded-full bg-gray-600 shadow-inner flex items-center justify-center"><div className="w-1.5 h-0.5 bg-gray-800 transform rotate-12"></div></div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-12 justify-items-center relative z-10">
                          <Knob 
                            label="Speed" value={playbackRate} min={0.5} max={2.0} step={0.01} 
                            onChange={(v) => updateActiveRegionSettings({ playbackRate: v })}
                            color="blue" unit="x"
                          />
                          <Knob 
                            label="Filter" value={filterVal} min={-100} max={100} step={1}
                            onChange={(v) => updateActiveRegionSettings({ filterVal: v })}
                            color="cyan" unit="%" displayValue={filterVal < -5 ? 'LOW' : filterVal > 5 ? 'HIGH' : 'OFF'}
                          />
                          
                          <div className="flex flex-col items-center justify-between h-full pt-1">
                              <div className="relative w-16 h-16 rounded-full bg-gray-800 border-2 border-gray-700 shadow-inner flex items-center justify-center group">
                                  <button 
                                    onClick={() => updateActiveRegionSettings({ isReverse: !isReverse })}
                                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isReverse ? 'bg-yellow-500 shadow-[0_0_15px_#eab308]' : 'bg-gray-700 hover:bg-gray-600'}`}
                                  >
                                      <ReverseIcon className={`w-6 h-6 ${isReverse ? 'text-black' : 'text-gray-400'}`} />
                                  </button>
                              </div>
                              <div className="mt-2 text-center">
                                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Direction</label>
                                  <div className={`text-[10px] font-mono font-bold ${isReverse ? 'text-yellow-500' : 'text-gray-500'}`}>{isReverse ? 'REV' : 'FWD'}</div>
                              </div>
                          </div>

                          <Knob 
                            label="Wobble" value={wobbleRate} min={0} max={10} step={0.1}
                            onChange={(v) => updateActiveRegionSettings({ wobbleRate: v })}
                            color="indigo" unit="Hz" displayValue={wobbleRate === 0 ? 'OFF' : undefined}
                          />
                          <Knob 
                            label="Stutter" value={chopperRate} min={0} max={15} step={0.5}
                            onChange={(v) => updateActiveRegionSettings({ chopperRate: v })}
                            color="green" unit="Hz" displayValue={chopperRate === 0 ? 'OFF' : undefined}
                          />
                          <Knob 
                            label="Crunch" value={distortion} min={0} max={100} step={1}
                            onChange={(v) => updateActiveRegionSettings({ distortion: v })}
                            color="red" unit="%"
                          />
                      </div>
                  </div>
              </div>
          </div>
      </div>

      {/* MIXER RACK */}
      <div className="bg-[#0f172a] border-t border-gray-800 p-4 h-48 shrink-0 relative z-30 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
          <div className="absolute top-2 left-2 text-gray-700">+</div>
          <div className="absolute top-2 right-2 text-gray-700">+</div>

          <div className="flex h-full max-w-4xl mx-auto items-center justify-center space-x-12">
              <Fader label="BACKING" value={volBacking} onChange={setVolBacking} color="blue" />
              <Fader label="AI FX" value={volFX} onChange={setVolFX} color="yellow" />
          </div>
      </div>
    </div>
  );
};

export default StudioDAW;
