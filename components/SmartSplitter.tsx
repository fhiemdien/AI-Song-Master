import React, { useState, useEffect, useRef } from 'react';
import { LayersIcon, DownloadIcon, StopIcon, SpeedIcon, UploadIcon, VolumeIcon, MagicIcon, CloudIcon, DiamondIcon, WaveIcon } from './Icons.tsx';
import { decodeAudioData, bufferToWav } from '../utils/audioUtils.ts';
import { GoogleGenAI } from "@google/genai";

interface SmartSplitterProps {
  originalFile: File | null;
  onBack: () => void;
}

interface SplitSegment {
  id: number;
  name: string;
  start: number;
  end: number;
  duration: number;
  speed: number; // Anti-fingerprint speed factor
  blobUrl?: string;
  isProcessing: boolean;
}

type MathAlgo = 'FRACTAL_DRONE' | 'CHAOS_RHYTHM' | 'LORENZ_BINAURAL' | null;

const SmartSplitter: React.FC<SmartSplitterProps> = ({ originalFile, onBack }) => {
  // Input 1: Music
  const [musicBuffer, setMusicBuffer] = useState<AudioBuffer | null>(null);
  
  // Input 2: Noise/Texture
  const [noiseFile, setNoiseFile] = useState<File | null>(null);
  const [noiseBuffer, setNoiseBuffer] = useState<AudioBuffer | null>(null);
  const [noiseVolume, setNoiseVolume] = useState(0.15); // Default low volume (-16dB approx)

  // Master (Mixed) Buffer used for splitting
  const [masterBuffer, setMasterBuffer] = useState<AudioBuffer | null>(null);

  const [segmentCount, setSegmentCount] = useState(4);
  const [baseName, setBaseName] = useState('segment');
  const [segments, setSegments] = useState<SplitSegment[]>([]);
  
  const [isLoadingMusic, setIsLoadingMusic] = useState(false);
  const [isLoadingNoise, setIsLoadingNoise] = useState(false);
  const [isMixing, setIsMixing] = useState(false);
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  // PHILOGIV MATH ENGINE STATE
  const [showMathModal, setShowMathModal] = useState(false);
  const [mathAlgo, setMathAlgo] = useState<MathAlgo>('FRACTAL_DRONE');
  
  // Manual Mix Ratios (0.0 - 1.0)
  const [mixFractal, setMixFractal] = useState(0.8);
  const [mixChaos, setMixChaos] = useState(0.1);
  const [mixPhi, setMixPhi] = useState(0.1);

  const [baseFreq, setBaseFreq] = useState(432); // Cosmic frequency default
  const [mathDuration, setMathDuration] = useState(30);
  const [isGeneratingMath, setIsGeneratingMath] = useState(false);
  const [cosmicSeed, setCosmicSeed] = useState<string>('123'); // THE SEED

  // 1. Load Original Music
  useEffect(() => {
    if (originalFile) {
      setIsLoadingMusic(true);
      const name = originalFile.name.split('.')[0] || 'segment';
      setBaseName(name);

      decodeAudioData(originalFile).then(buffer => {
        setMusicBuffer(buffer);
        setMasterBuffer(buffer); // Initially, master is just music
        setIsLoadingMusic(false);
        calculateSegments(buffer, 4, name);
      }).catch(err => {
        console.error(err);
        setIsLoadingMusic(false);
      });
    }
  }, [originalFile]);

  // 2. Load Noise File
  const handleNoiseUpload = (files: FileList | null) => {
      if (files && files.length > 0) {
          const file = files[0];
          setNoiseFile(file);
          setIsLoadingNoise(true);
          decodeAudioData(file).then(buffer => {
              setNoiseBuffer(buffer);
              setIsLoadingNoise(false);
          }).catch(err => {
              console.error(err);
              setIsLoadingNoise(false);
          });
      }
  };

  const handleDownloadNoise = () => {
      if (!noiseBuffer || !noiseFile) return;
      const blob = bufferToWav(noiseBuffer);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = noiseFile.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  };

  // 3. Mixing Logic (The Core Request)
  const mixLayers = async () => {
      if (!musicBuffer) return;
      setIsMixing(true);

      // Create OfflineContext matching the Music duration
      const offlineCtx = new OfflineAudioContext(2, musicBuffer.length, musicBuffer.sampleRate);

      // Layer 1: Music (Main)
      const musicSource = offlineCtx.createBufferSource();
      musicSource.buffer = musicBuffer;
      const musicGain = offlineCtx.createGain();
      musicGain.gain.value = 1.0; // Keep original volume
      musicSource.connect(musicGain);
      musicGain.connect(offlineCtx.destination);
      musicSource.start(0);

      // Layer 2: Noise (Background)
      if (noiseBuffer) {
          const noiseSource = offlineCtx.createBufferSource();
          noiseSource.buffer = noiseBuffer;
          const noiseGainNode = offlineCtx.createGain();
          noiseGainNode.gain.value = noiseVolume; // User controlled volume (Low by default)

          // ALGORITHM: Random Cut Noise
          // If Noise is longer than Music: Pick a random start point.
          // If Noise is shorter: Loop it.
          
          if (noiseBuffer.duration > musicBuffer.duration) {
              const maxOffset = noiseBuffer.duration - musicBuffer.duration;
              const randomOffset = Math.random() * maxOffset;
              // Play a slice of the noise
              noiseSource.start(0, randomOffset, musicBuffer.duration);
          } else {
              noiseSource.loop = true;
              noiseSource.start(0);
          }

          noiseSource.connect(noiseGainNode);
          noiseGainNode.connect(offlineCtx.destination);
      }

      // Render the Mix
      const mixedBuffer = await offlineCtx.startRendering();
      setMasterBuffer(mixedBuffer);
      setIsMixing(false);

      // Auto-recalculate segments based on new mix
      calculateSegments(mixedBuffer, segmentCount, baseName);
  };

  const calculateSegments = (buffer: AudioBuffer, count: number, currentBaseName: string) => {
    const newSegments: SplitSegment[] = [];
    const totalDuration = buffer.duration;
    
    const step = Math.max(10, totalDuration / count); 

    for (let i = 0; i < count; i++) {
        // Random duration between 120 and 140
        const duration = 120 + Math.random() * 20; 
        
        // Random Speed: 0.97x - 1.03x (Anti-fingerprint)
        const speed = 0.97 + (Math.random() * 0.06);

        // Start time: Grid + Random Jitter (-20s to +20s)
        let start = (i * step) + (Math.random() * 40 - 20);
        
        if (start < 0) start = Math.random() * 10;
        if (start >= totalDuration) start = start % totalDuration;

        const endSource = start + (duration * speed);

        newSegments.push({
            id: i + 1,
            name: `${currentBaseName}_${i + 1}`,
            start: start,
            end: endSource, 
            duration: duration,
            speed: speed,
            isProcessing: false
        });
    }
    setSegments(newSegments);
  };

  const handleRecalculate = () => {
      // Trigger Mix first if noise is present, then calculate
      if (noiseBuffer) {
          mixLayers();
      } else if (musicBuffer) {
          calculateSegments(musicBuffer, segmentCount, baseName);
      }
  };

  const handleSegmentNameChange = (id: number, newName: string) => {
      setSegments(prev => prev.map(seg => seg.id === id ? { ...seg, name: newName } : seg));
  };

  const renderSegment = async (segment: SplitSegment): Promise<string> => {
      if (!masterBuffer) throw new Error("No Audio");
      
      const offlineCtx = new OfflineAudioContext(2, segment.duration * masterBuffer.sampleRate, masterBuffer.sampleRate);
      
      const fadeDuration = 2.0; 
      const masterGain = offlineCtx.createGain();
      masterGain.connect(offlineCtx.destination);
      
      masterGain.gain.setValueAtTime(0, 0);
      masterGain.gain.linearRampToValueAtTime(1, fadeDuration);
      masterGain.gain.setValueAtTime(1, segment.duration - fadeDuration);
      masterGain.gain.linearRampToValueAtTime(0, segment.duration);

      let cursor = 0;
      let currentReadPos = segment.start;
      
      while (cursor < segment.duration) {
          const safeReadPos = currentReadPos % masterBuffer.duration;
          const availableInChunk = masterBuffer.duration - safeReadPos;
          const neededOutput = segment.duration - cursor;
          const neededSource = neededOutput * segment.speed;
          const durToPlaySource = Math.min(availableInChunk, neededSource);
          const durToPlayOutput = durToPlaySource / segment.speed;
          
          const source = offlineCtx.createBufferSource();
          source.buffer = masterBuffer;
          source.playbackRate.value = segment.speed; 
          source.connect(masterGain);
          
          source.start(cursor, safeReadPos, durToPlaySource);
          
          cursor += durToPlayOutput;
          currentReadPos += durToPlaySource;
      }

      const rendered = await offlineCtx.startRendering();
      const blob = bufferToWav(rendered);
      return URL.createObjectURL(blob);
  };

  const processAll = async () => {
      setIsProcessingAll(true);
      const newSegments = [...segments];
      
      for (let i = 0; i < newSegments.length; i++) {
          newSegments[i].isProcessing = true;
          setSegments([...newSegments]);
          
          try {
              const url = await renderSegment(newSegments[i]);
              newSegments[i].blobUrl = url;
          } catch(e) {
              console.error(e);
          } finally {
              newSegments[i].isProcessing = false;
              setSegments([...newSegments]);
          }
      }
      setIsProcessingAll(false);
  };

  // --- PHILOGIV MATH ENGINE V2 (Coupled Systems) ---
  
  const stringToSeed = (str: string) => {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
          const char = str.charCodeAt(i);
          hash = ((hash << 5) - hash) + char;
          hash = hash & hash; 
      }
      return Math.abs(hash);
  };

  class SeededRNG {
      seed: number;
      constructor(seedVal: number) { this.seed = seedVal; }
      next() {
          const x = Math.sin(this.seed++) * 10000;
          return x - Math.floor(x);
      }
  }

  // Handle Preset Toggle
  const handlePresetSelect = (algo: MathAlgo) => {
      if (mathAlgo === algo) {
          // Deselect / Toggle off
          setMathAlgo(null);
      } else {
          // Select and set preset values
          setMathAlgo(algo);
          if (algo === 'FRACTAL_DRONE') { setMixFractal(0.8); setMixChaos(0.1); setMixPhi(0.1); }
          if (algo === 'CHAOS_RHYTHM') { setMixFractal(0.3); setMixChaos(0.6); setMixPhi(0.1); }
          if (algo === 'LORENZ_BINAURAL') { setMixFractal(0.2); setMixChaos(0.2); setMixPhi(0.6); }
      }
  };

  // Handle Slider Change (auto-switches to Manual)
  const handleSliderChange = (type: 'FRACTAL' | 'CHAOS' | 'PHI', val: number) => {
      setMathAlgo(null); // Switch to manual
      if (type === 'FRACTAL') setMixFractal(val);
      if (type === 'CHAOS') setMixChaos(val);
      if (type === 'PHI') setMixPhi(val);
  };

  // --- GENERATE MIXED CORE ---
  const generateMathLayer = async () => {
      setIsGeneratingMath(true);
      
      try {
          // 1. DETERMINE MIX RATIOS
          // Now strictly using state values
          const mixRatio = [mixFractal, mixChaos, mixPhi];

          const numericSeed = stringToSeed(cosmicSeed);
          const rng = new SeededRNG(numericSeed);

          const sampleRate = 44100;
          const duration = mathDuration;
          const totalSamples = sampleRate * duration;
          
          // We use OfflineContext to build the graph (Filters, Connections)
          const ctx = new OfflineAudioContext(2, totalSamples, sampleRate);

          // --- 1. GENERATE RAW DATA BUFFERS ---
          
          // A. FRACTAL DRONE RAW (Pure Sine Summation)
          const fractalBuffer = ctx.createBuffer(1, totalSamples, sampleRate);
          const fData = fractalBuffer.getChannelData(0);
          const PHI = 1.61803398875;
          const f1 = baseFreq;
          // Harmonics
          for(let i=0; i<totalSamples; i++) {
              const t = i / sampleRate;
              fData[i] = (
                  1.0 * Math.sin(2 * Math.PI * f1 * t) +
                  0.5 * Math.sin(2 * Math.PI * (f1 * PHI) * t) +
                  0.25 * Math.sin(2 * Math.PI * (f1 * PHI * PHI) * t)
              ) * 0.5; // Scale down
          }

          // B. CHAOS LFO (Control Signal for Breathing)
          // Logistic Map: x_n+1 = r * x_n * (1 - x_n)
          // We generate at low rate then linear interpolate
          const chaosLFOBuffer = ctx.createBuffer(1, totalSamples, sampleRate);
          const lfoData = chaosLFOBuffer.getChannelData(0);
          
          const r = 3.6 + (rng.next() * 0.39); // Chaos region
          let x_chaos = 0.5;
          const controlRate = 10; // 10Hz control points
          const samplesPerControl = sampleRate / controlRate;
          
          let currentControlVal = x_chaos;
          let nextControlVal = x_chaos;
          
          for(let i=0; i<totalSamples; i++) {
              if (i % Math.floor(samplesPerControl) === 0) {
                  currentControlVal = nextControlVal;
                  x_chaos = r * x_chaos * (1 - x_chaos);
                  nextControlVal = x_chaos;
              }
              // Linear Interpolation
              const progress = (i % samplesPerControl) / samplesPerControl;
              lfoData[i] = currentControlVal + (nextControlVal - currentControlVal) * progress;
          }

          // C. CHAOS AUDIO (Noise modulated by LFO)
          const chaosAudioBuffer = ctx.createBuffer(1, totalSamples, sampleRate);
          const cData = chaosAudioBuffer.getChannelData(0);
          for(let i=0; i<totalSamples; i++) {
              const noise = Math.random() * 2 - 1;
              cData[i] = noise * lfoData[i]; // Modulate amplitude by LFO
          }

          // D. BUTTERFLY PHI (Lorenz Attractor)
          const butterflyBuffer = ctx.createBuffer(2, totalSamples, sampleRate); // Stereo
          const bL = butterflyBuffer.getChannelData(0);
          const bR = butterflyBuffer.getChannelData(1);
          
          let lx = 0.1, ly = 0, lz = 0;
          const sigma = 10, rho = 28, beta = 8/3, dt = 0.005;
          const carrierFreq = baseFreq * 40; // High freq carrier for texture
          
          for(let i=0; i<totalSamples; i++) {
              if(i % 50 === 0) { // Update physics every 50 samples
                  const dx = sigma * (ly - lx) * dt;
                  const dy = (lx * (rho - lz) - ly) * dt;
                  const dz = (lx * ly - beta * lz) * dt;
                  lx += dx; ly += dy; lz += dz;
              }
              // Pan based on X
              let pan = lx / 20; 
              pan = Math.max(-1, Math.min(1, pan));
              
              // High freq signal mixed with noise
              const signal = (Math.sin(2 * Math.PI * carrierFreq * (i/sampleRate)) + (Math.random()*0.5));
              
              bL[i] = signal * 0.5 * (1 - pan);
              bR[i] = signal * 0.5 * (1 + pan);
          }

          // --- 2. BUILD THE AUDIO GRAPH ---

          // FRACTAL PATH (Low Pass < 200Hz)
          const fracSource = ctx.createBufferSource();
          fracSource.buffer = fractalBuffer;
          const fracFilter = ctx.createBiquadFilter();
          fracFilter.type = 'lowpass';
          fracFilter.frequency.value = 200;
          const fracGain = ctx.createGain();
          
          // Connect Fractal
          fracSource.connect(fracFilter);
          fracFilter.connect(fracGain);
          fracGain.connect(ctx.destination); // Mono to Stereo auto-upmix

          // CHAOS MODULATION PATH
          const lfoSource = ctx.createBufferSource();
          lfoSource.buffer = chaosLFOBuffer;
          const lfoGain = ctx.createGain();
          lfoGain.gain.value = 0.6; // Modulation Depth
          lfoSource.connect(lfoGain);
          lfoGain.connect(fracGain.gain); // Modulate Fractal Gain!
          
          // Set Base Gain for Fractal (This is the starting point before modulation)
          fracGain.gain.value = 0.4; 

          // CHAOS AUDIO PATH (Bandpass 500-2000Hz)
          const chaosSource = ctx.createBufferSource();
          chaosSource.buffer = chaosAudioBuffer;
          const chaosFilter = ctx.createBiquadFilter();
          chaosFilter.type = 'bandpass';
          chaosFilter.frequency.value = 1000;
          chaosFilter.Q.value = 1;
          const chaosGain = ctx.createGain();
          
          chaosSource.connect(chaosFilter);
          chaosFilter.connect(chaosGain);
          chaosGain.connect(ctx.destination);

          // BUTTERFLY PATH (High Pass > 2000Hz)
          const butterSource = ctx.createBufferSource();
          butterSource.buffer = butterflyBuffer;
          const butterFilter = ctx.createBiquadFilter();
          butterFilter.type = 'highpass';
          butterFilter.frequency.value = 2000;
          const butterGain = ctx.createGain();
          
          butterSource.connect(butterFilter);
          butterFilter.connect(butterGain);
          butterGain.connect(ctx.destination);

          // --- 3. APPLY MIX RATIOS ---
          // Re-wiring Fractal for Volume Control
          fracGain.disconnect();
          const masterFracGain = ctx.createGain();
          masterFracGain.gain.value = mixRatio[0];
          fracGain.connect(masterFracGain);
          masterFracGain.connect(ctx.destination);

          chaosGain.gain.value = mixRatio[1];
          butterGain.gain.value = mixRatio[2];

          // START SOURCES
          fracSource.start();
          lfoSource.start();
          chaosSource.start();
          butterSource.start();

          // RENDER
          const renderedBuffer = await ctx.startRendering();
          
          setNoiseBuffer(renderedBuffer);
          setNoiseFile(new File([], `Philogiv_${mathAlgo || 'CUSTOM'}_${cosmicSeed}.wav`));
          setIsLoadingNoise(false);
          setShowMathModal(false);
          
      } catch (err) {
          console.error("Math Gen failed", err);
          alert("Failed to generate structural layer.");
      } finally {
          setIsGeneratingMath(false);
      }
  };

  const formatTime = (s: number) => {
      const m = Math.floor(s / 60);
      const sec = Math.floor(s % 60);
      const ms = Math.floor((s % 1) * 100);
      return `${m}:${sec < 10 ? '0' : ''}${sec}.${ms < 10 ? '0' : ''}${ms}`;
  };

  const noiseVolumeDb = noiseVolume === 0 ? -100 : 20 * Math.log10(noiseVolume);

  return (
    <div className="w-full h-full fixed inset-0 bg-[#0f172a] z-50 flex flex-col overflow-hidden font-sans text-gray-200">
       <div className="absolute inset-0 z-0 pointer-events-none opacity-20" 
           style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #1e293b 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
      
      {/* MATH ENGINE MODAL */}
      {showMathModal && (
          <div className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4 backdrop-blur-md">
              <div className="bg-[#0b0f19] rounded-xl border border-cyan-500/30 shadow-[0_0_50px_rgba(6,182,212,0.15)] max-w-lg w-full p-6 animate-fade-in relative overflow-hidden">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-3xl pointer-events-none"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/10 blur-3xl pointer-events-none"></div>

                  <div className="flex justify-between items-center mb-6 relative z-10">
                      <h3 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 flex items-center gap-3 tracking-tight">
                          <DiamondIcon className="w-6 h-6 text-cyan-400"/>
                          PHILOGIV MATH ENGINE
                      </h3>
                      <button onClick={() => setShowMathModal(false)} className="text-gray-500 hover:text-white transition-colors text-2xl font-light">&times;</button>
                  </div>
                  
                  <div className="space-y-6 relative z-10">
                      
                      {/* Seed Input */}
                      <div className="bg-gradient-to-r from-cyan-900/30 to-blue-900/30 p-4 rounded-lg border border-cyan-500/30">
                          <label className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-2 block">Cosmic Seed (Enter anything)</label>
                          <div className="relative">
                            <input 
                                type="text" 
                                value={cosmicSeed}
                                onChange={(e) => setCosmicSeed(e.target.value)}
                                className="w-full bg-[#0f172a] border border-cyan-500/50 rounded-md py-2 px-3 text-white font-mono font-bold tracking-wider focus:outline-none focus:ring-2 focus:ring-cyan-500 shadow-inner"
                                placeholder="e.g., Your Name, 999, Lucky"
                            />
                            <div className="absolute right-3 top-2.5 text-[10px] text-cyan-600">HASH: {stringToSeed(cosmicSeed).toString(16).toUpperCase().slice(0,6)}</div>
                          </div>
                          <p className="text-[9px] text-cyan-300/60 mt-2 leading-tight">
                              This seed generates a unique mathematical fingerprint for your audio. Changing this value completely alters the chaotic patterns.
                          </p>
                      </div>

                      {/* Algorithm Selection (Presets) */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {[
                              { id: 'FRACTAL_DRONE', label: 'Fractal Drone', desc: 'Breathing Texture', icon: <WaveIcon className="w-4 h-4"/>, color: 'cyan' },
                              { id: 'CHAOS_RHYTHM', label: 'Chaos Rhythm', desc: 'Logistic Map Beat', icon: <SpeedIcon className="w-4 h-4"/>, color: 'green' },
                              { id: 'LORENZ_BINAURAL', label: 'Butterfly Phi', desc: 'Lorenz Attractor', icon: <CloudIcon className="w-4 h-4"/>, color: 'purple' }
                          ].map(algo => (
                              <button
                                key={algo.id}
                                onClick={() => handlePresetSelect(algo.id as MathAlgo)}
                                className={`p-3 rounded-lg border flex flex-col items-center justify-center gap-2 text-center transition-all duration-300 ${
                                    mathAlgo === algo.id 
                                    ? `bg-${algo.color}-900/30 border-${algo.color}-400 text-${algo.color}-100 shadow-[0_0_15px_rgba(255,255,255,0.1)] ring-1 ring-${algo.color}-500` 
                                    : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:bg-gray-800 hover:border-gray-500'
                                }`}
                              >
                                  {algo.icon}
                                  <div>
                                      <div className="text-xs font-bold uppercase">{algo.label}</div>
                                      <div className="text-[9px] opacity-70">{algo.desc}</div>
                                  </div>
                              </button>
                          ))}
                      </div>

                      {/* MIXING CONSOLE (Editable Ratios) */}
                      <div className="bg-black/40 rounded border border-white/5 p-4 space-y-3">
                         <div className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-1">Topology Mixer (Mix Ratio)</div>
                         
                         {/* FRACTAL SLIDER */}
                         <div className="flex items-center gap-3">
                             <span className="text-[10px] font-bold text-cyan-400 w-16">FRACTAL</span>
                             <input 
                                type="range" min="0" max="1" step="0.05"
                                value={mixFractal}
                                onChange={(e) => handleSliderChange('FRACTAL', parseFloat(e.target.value))}
                                className="flex-1 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                             />
                             <input 
                                type="number" min="0" max="1" step="0.1"
                                value={mixFractal}
                                onChange={(e) => handleSliderChange('FRACTAL', parseFloat(e.target.value))}
                                className="w-12 bg-gray-900 border border-gray-700 rounded text-[10px] text-cyan-400 font-mono text-center focus:outline-none focus:border-cyan-500"
                             />
                         </div>

                         {/* CHAOS SLIDER */}
                         <div className="flex items-center gap-3">
                             <span className="text-[10px] font-bold text-green-400 w-16">CHAOS</span>
                             <input 
                                type="range" min="0" max="1" step="0.05"
                                value={mixChaos}
                                onChange={(e) => handleSliderChange('CHAOS', parseFloat(e.target.value))}
                                className="flex-1 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-green-400"
                             />
                             <input 
                                type="number" min="0" max="1" step="0.1"
                                value={mixChaos}
                                onChange={(e) => handleSliderChange('CHAOS', parseFloat(e.target.value))}
                                className="w-12 bg-gray-900 border border-gray-700 rounded text-[10px] text-green-400 font-mono text-center focus:outline-none focus:border-green-500"
                             />
                         </div>

                         {/* PHI SLIDER */}
                         <div className="flex items-center gap-3">
                             <span className="text-[10px] font-bold text-purple-400 w-16">PHI</span>
                             <input 
                                type="range" min="0" max="1" step="0.05"
                                value={mixPhi}
                                onChange={(e) => handleSliderChange('PHI', parseFloat(e.target.value))}
                                className="flex-1 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-400"
                             />
                             <input 
                                type="number" min="0" max="1" step="0.1"
                                value={mixPhi}
                                onChange={(e) => handleSliderChange('PHI', parseFloat(e.target.value))}
                                className="w-12 bg-gray-900 border border-gray-700 rounded text-[10px] text-purple-400 font-mono text-center focus:outline-none focus:border-purple-500"
                             />
                         </div>
                         
                         {/* Visual Bar */}
                         <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden flex mt-2">
                             <div style={{ width: `${(mixFractal / (mixFractal + mixChaos + mixPhi || 1)) * 100}%` }} className="bg-cyan-500 transition-all duration-300"></div>
                             <div style={{ width: `${(mixChaos / (mixFractal + mixChaos + mixPhi || 1)) * 100}%` }} className="bg-green-500 transition-all duration-300"></div>
                             <div style={{ width: `${(mixPhi / (mixFractal + mixChaos + mixPhi || 1)) * 100}%` }} className="bg-purple-500 transition-all duration-300"></div>
                         </div>
                      </div>

                      {/* Controls */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gray-900/50 p-3 rounded-lg border border-gray-800 space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">Frequency</label>
                                <span className="text-[10px] font-mono text-cyan-400">{baseFreq} Hz</span>
                            </div>
                            <input 
                                type="range" min="40" max="5000" step="1"
                                value={baseFreq}
                                onChange={(e) => setBaseFreq(parseInt(e.target.value))}
                                className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                            />
                        </div>
                         <div className="bg-gray-900/50 p-3 rounded-lg border border-gray-800 space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-[10px] font-bold text-gray-400 uppercase">Duration</label>
                                <span className="text-[10px] font-mono text-purple-400">{mathDuration}s</span>
                            </div>
                            <input 
                                type="range" min="10" max="120" step="10"
                                value={mathDuration}
                                onChange={(e) => setMathDuration(parseInt(e.target.value))}
                                className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                            />
                        </div>
                      </div>

                      {/* NEW: VOLUME CONTROL IN MODAL */}
                      <div className="bg-gray-900/50 p-3 rounded-lg border border-gray-800 space-y-2">
                          <div className="flex items-center justify-between">
                             <label className="text-[10px] font-bold text-gray-400 uppercase">Master Gain</label>
                             <span className={`text-[10px] font-mono font-bold ${noiseVolumeDb > -10 ? 'text-red-400' : 'text-green-400'}`}>
                                {noiseVolumeDb <= -100 ? '-inf dB' : `${noiseVolumeDb.toFixed(1)} dB`}
                             </span>
                          </div>
                          <input 
                             type="range" min="0" max="1" step="0.01"
                             value={noiseVolume}
                             onChange={(e) => setNoiseVolume(parseFloat(e.target.value))}
                             className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-green-500"
                          />
                      </div>

                  </div>

                  <button 
                    onClick={generateMathLayer}
                    disabled={isGeneratingMath}
                    className="mt-6 w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold py-4 rounded-lg shadow-lg flex items-center justify-center gap-3 disabled:opacity-50 tracking-wider relative z-10 group"
                  >
                      {isGeneratingMath ? (
                          <>
                             <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                             CALCULATING CHAOS...
                          </>
                      ) : (
                          <>
                             <DiamondIcon className="w-5 h-5 group-hover:rotate-180 transition-transform duration-700"/> 
                             SYNTHESIZE COUPLED SYSTEM
                          </>
                      )}
                  </button>
              </div>
          </div>
      )}

      <div className="relative z-10 flex flex-col h-full max-w-7xl mx-auto w-full p-4 sm:p-6">
          
          {/* Header */}
          <div className="flex justify-between items-center mb-6 bg-[#1e293b]/80 p-4 rounded-xl border border-gray-700 backdrop-blur-md">
              <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-green-500 to-teal-500 rounded-lg shadow-lg">
                      <LayersIcon className="w-6 h-6 text-white"/>
                  </div>
                  <div>
                      <h1 className="text-2xl font-black text-white tracking-tight">SMART SPLITTER</h1>
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-gray-400">Batch generate streaming-optimized segments</p>
                        <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 rounded border border-green-500/30 font-bold flex items-center gap-1">
                            <SpeedIcon className="w-3 h-3" /> Anti-Fingerprint Active
                        </span>
                      </div>
                  </div>
              </div>
              <button onClick={onBack} className="text-gray-400 hover:text-white transition-colors">
                  <StopIcon className="w-6 h-6"/>
              </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-0">
              
              {/* LEFT COLUMN: Configuration */}
              <div className="lg:col-span-4 flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-2">
                  
                  {/* 1. LAYER MANAGER */}
                  <div className="bg-[#1e293b]/50 p-5 rounded-xl border border-gray-700/50">
                      <h3 className="text-xs font-bold text-gray-400 uppercase mb-4 flex items-center gap-2">
                          <LayersIcon className="w-4 h-4"/> Input Layers (The Mixer)
                      </h3>

                      {/* Layer 1: Music */}
                      <div className="mb-4 p-3 bg-gray-900/50 rounded-lg border border-gray-700 flex justify-between items-center">
                          <div className="flex items-center gap-3">
                             <div className="w-8 h-8 bg-blue-500/20 rounded flex items-center justify-center text-blue-400 font-bold text-xs">A</div>
                             <div className="overflow-hidden">
                                 <div className="text-xs font-bold text-white truncate w-32">{originalFile?.name}</div>
                                 <div className="text-[10px] text-gray-500">{musicBuffer ? formatTime(musicBuffer.duration) : 'Loading...'}</div>
                             </div>
                          </div>
                          <div className="text-xs font-bold text-green-400">MAIN</div>
                      </div>

                      {/* Layer 2: Noise */}
                      <div className="mb-4 p-3 bg-gray-900/50 rounded-lg border border-dashed border-gray-600 hover:border-gray-500 transition-colors relative group">
                          {!noiseFile ? (
                              <div className="flex flex-col gap-3">
                                  <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-white/5 rounded transition-colors">
                                      <div className="w-8 h-8 bg-gray-700 rounded flex items-center justify-center text-gray-400">
                                          <UploadIcon className="w-4 h-4"/>
                                      </div>
                                      <div className="flex-1">
                                          <div className="text-xs font-bold text-gray-300">Upload Noise File</div>
                                          <div className="text-[10px] text-gray-500">Rain, Wind, Vinyl...</div>
                                      </div>
                                      <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleNoiseUpload(e.target.files)} />
                                  </label>
                                  
                                  <div className="h-px bg-gray-700 w-full"></div>
                                  
                                  <button 
                                    onClick={() => setShowMathModal(true)}
                                    className="flex items-center gap-3 cursor-pointer p-2 hover:bg-white/5 rounded transition-colors text-left"
                                  >
                                      <div className="w-8 h-8 bg-gradient-to-br from-cyan-600 to-blue-600 rounded flex items-center justify-center text-white shadow-lg">
                                          <DiamondIcon className="w-4 h-4"/>
                                      </div>
                                      <div className="flex-1">
                                          <div className="text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-blue-300">Philogiv Math Engine</div>
                                          <div className="text-[10px] text-gray-500">Fractal & Golden Ratio...</div>
                                      </div>
                                  </button>
                              </div>
                          ) : (
                              <div className="flex flex-col gap-2">
                                  <div className="flex justify-between items-center">
                                      <div className="flex items-center gap-3">
                                          <div className="w-8 h-8 bg-cyan-500/20 rounded flex items-center justify-center text-cyan-400 font-bold text-xs">B</div>
                                          <div className="overflow-hidden">
                                              <div className="text-xs font-bold text-white truncate w-32">{noiseFile.name}</div>
                                              <div className="text-[10px] text-gray-500">
                                                  {isLoadingNoise ? 'Decoding...' : noiseBuffer ? (noiseBuffer.duration > (musicBuffer?.duration || 0) ? 'Random Cut Mode' : 'Loop Mode') : ''}
                                              </div>
                                          </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                          <button 
                                            onClick={() => setShowMathModal(true)}
                                            className="text-gray-400 hover:text-cyan-400 transition-colors p-1"
                                            title="Edit / Regenerate Layer"
                                          >
                                              <DiamondIcon className="w-4 h-4"/>
                                          </button>
                                          <button 
                                            onClick={handleDownloadNoise}
                                            className="text-gray-400 hover:text-green-400 transition-colors p-1"
                                            title="Download Math Layer"
                                          >
                                              <DownloadIcon className="w-4 h-4"/>
                                          </button>
                                          <button onClick={() => {setNoiseFile(null); setNoiseBuffer(null);}} className="text-red-400 hover:text-red-300 text-xs font-bold px-1">&times;</button>
                                      </div>
                                  </div>
                              </div>
                          )}
                      </div>

                      <button 
                        onClick={handleRecalculate}
                        disabled={isMixing || !musicBuffer}
                        className={`w-full py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                            noiseBuffer 
                            ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/20' 
                            : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                        }`}
                      >
                          {isMixing ? 'Mixing Layers...' : noiseBuffer ? 'Mix Layers & Recalculate' : 'Recalculate Segments'}
                          {!isMixing && <MagicIcon className="w-3 h-3"/>}
                      </button>
                  </div>

                  {/* 2. SETTINGS */}
                  <div className="bg-[#1e293b]/50 p-5 rounded-xl border border-gray-700/50 space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Base Filename</label>
                          <input 
                            type="text" 
                            value={baseName}
                            onChange={(e) => setBaseName(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-600 rounded-lg py-2 px-3 text-sm font-bold text-white focus:ring-1 focus:ring-green-500 outline-none"
                          />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Segment Count</label>
                          <input 
                            type="number" 
                            min="1" max="20"
                            value={segmentCount}
                            onChange={(e) => setSegmentCount(parseInt(e.target.value) || 1)}
                            className="w-full bg-gray-900 border border-gray-600 rounded-lg py-2 px-3 text-sm font-bold text-white focus:ring-1 focus:ring-green-500 outline-none"
                          />
                      </div>
                  </div>

                  {/* 3. MASTER ACTION */}
                   <div className="bg-gradient-to-b from-[#1e293b] to-[#0f172a] p-5 rounded-xl border border-gray-700/50 text-center">
                        <h3 className="text-sm font-bold text-white mb-1">Ready to Render</h3>
                        <p className="text-[10px] text-gray-500 mb-4">
                            Source: {formatTime(masterBuffer?.duration || 0)}
                            {noiseBuffer && <span className="text-cyan-400"> (+ Math Layer)</span>}
                        </p>
                        <button 
                            onClick={processAll}
                            disabled={isProcessingAll || !masterBuffer}
                            className="w-full bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-500 hover:to-teal-500 text-white font-bold py-3 px-4 rounded-lg shadow-lg shadow-green-500/20 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        >
                            {isProcessingAll ? 'Rendering All...' : 'Generate All Segments'}
                        </button>
                   </div>
              </div>

              {/* RIGHT COLUMN: Results */}
              <div className="lg:col-span-8 flex flex-col h-full bg-[#0f172a] rounded-xl border border-gray-800 overflow-hidden">
                  <div className="bg-[#1e293b] px-4 py-3 border-b border-gray-700 flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-400 uppercase">Segment List</span>
                      <span className="text-[10px] text-gray-500">{segments.length} tracks generated</span>
                  </div>
                  
                  <div className="overflow-y-auto custom-scrollbar flex-1">
                      <table className="w-full text-left">
                          <thead className="bg-[#1e293b]/50 sticky top-0 z-10 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                              <tr>
                                  <th className="p-3 w-10 text-center">#</th>
                                  <th className="p-3 w-1/3">Filename</th>
                                  <th className="p-3">Start Time</th>
                                  <th className="p-3">Info</th>
                                  <th className="p-3">Cut Type</th>
                                  <th className="p-3 text-right">Download</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-800">
                              {segments.map((seg) => (
                                  <tr key={seg.id} className="hover:bg-white/5 transition-colors group">
                                      <td className="p-3 text-center font-mono text-gray-500 text-xs">{seg.id}</td>
                                      <td className="p-3">
                                          <input 
                                            type="text" 
                                            value={seg.name}
                                            onChange={(e) => handleSegmentNameChange(seg.id, e.target.value)}
                                            className="w-full bg-transparent border-b border-gray-700 text-sm text-white font-bold focus:border-green-500 outline-none transition-colors px-1 py-0.5"
                                          />
                                      </td>
                                      <td className="p-3 font-mono text-blue-400 text-xs">{formatTime(seg.start)}</td>
                                      <td className="p-3">
                                          <div className="flex flex-col">
                                              <span className="font-mono text-white text-xs">{seg.duration.toFixed(1)}s</span>
                                              <span className="text-[9px] text-gray-500 font-mono">Speed: {seg.speed.toFixed(3)}x</span>
                                          </div>
                                      </td>
                                      <td className="p-3">
                                          {seg.end > (masterBuffer?.duration || 0) ? (
                                              <span className="text-[9px] bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded border border-yellow-500/30">Looped</span>
                                          ) : (
                                              <span className="text-[9px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded border border-green-500/30">Clean</span>
                                          )}
                                      </td>
                                      <td className="p-3 text-right">
                                          {seg.isProcessing ? (
                                              <span className="text-[10px] text-green-400 animate-pulse font-mono">RENDERING...</span>
                                          ) : seg.blobUrl ? (
                                              <a 
                                                href={seg.blobUrl} 
                                                download={`${seg.name}.wav`}
                                                className="inline-flex items-center bg-gray-800 hover:bg-green-600 text-white px-3 py-1.5 rounded text-xs font-bold transition-colors border border-gray-600 hover:border-green-500"
                                              >
                                                  <DownloadIcon className="w-3 h-3 mr-1"/> WAV
                                              </a>
                                          ) : (
                                              <span className="text-[10px] text-gray-600 italic">Pending</span>
                                          )}
                                      </td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                      {segments.length === 0 && !isLoadingMusic && (
                          <div className="p-12 text-center text-gray-500 italic text-sm">Upload music to generate segments.</div>
                      )}
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
};

export default SmartSplitter;