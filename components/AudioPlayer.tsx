import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PlayIcon, PauseIcon } from './Icons.tsx';
import { MasteringStyle } from '../types.ts';
import { createFilterChain } from '../utils/audioUtils.ts';

interface AudioPlayerProps {
  src: string;
  title: string;
  gain?: number;
  style?: MasteringStyle;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ src, title, gain = 1.0, style = MasteringStyle.NEUTRAL }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const filtersRef = useRef<AudioNode[]>([]);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const handlePlayPause = () => {
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        setIsPlaying(true);
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                if (error.name === 'AbortError') {
                    // Play was interrupted by pause, ignore.
                } else {
                    console.error("Playback error:", error);
                    setIsPlaying(false);
                }
            });
        }
      }
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Number(event.target.value);
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time) || !isFinite(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
        setCurrentTime(audioRef.current.currentTime);
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
        setDuration(audioRef.current.duration);
    }
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    if (audioRef.current) {
        audioRef.current.currentTime = 0;
        setCurrentTime(0);
    }
  }, []);

  // Effect to initialize and update the Audio Graph (Gain + Filters)
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      // 1. Initialize Audio Context and Gain Node if needed
      if (!audioContextRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const context = new AudioContextClass();
        const source = context.createMediaElementSource(audio);
        const gainNode = context.createGain();
        
        // Store refs
        audioContextRef.current = context;
        gainNodeRef.current = gainNode;
        
        // Connect source to gain.
        source.connect(gainNode);
      }

      const context = audioContextRef.current;
      const gainNode = gainNodeRef.current;

      if (!context || !gainNode) return;

      // 2. Update Gain
      gainNode.gain.value = gain;

      // 3. Rebuild the Effect Chain (Style Filters)
      
      // First, disconnect the gain node from whatever it was connected to (filters or destination)
      gainNode.disconnect();
      
      // Clean up old filters to prevent memory leaks and detached nodes
      filtersRef.current.forEach(node => node.disconnect());
      filtersRef.current = [];

      // Use shared utility to create filters
      const newFilters = createFilterChain(context, style);

      // 4. Connect the new chain: Gain -> Filter1 -> Filter2 ... -> Destination
      let currentNode: AudioNode = gainNode;
      
      newFilters.forEach(filter => {
        currentNode.connect(filter);
        currentNode = filter;
      });

      currentNode.connect(context.destination);
      filtersRef.current = newFilters;

      // Standard event listeners
      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('loadedmetadata', handleLoadedMetadata);
      audio.addEventListener('ended', handleEnded);

      return () => {
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audio.removeEventListener('ended', handleEnded);
      };
    }
  }, [src, gain, style, handleTimeUpdate, handleLoadedMetadata, handleEnded]);

  return (
    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 w-full transition-all duration-300">
      <audio ref={audioRef} src={src} preload="metadata" crossOrigin="anonymous" />
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-bold text-blue-400">{title}</h3>
        {style && style !== MasteringStyle.NEUTRAL && (
          <span className="text-xs font-bold px-2 py-1 rounded bg-blue-900 text-blue-200 border border-blue-700">
             {style}
          </span>
        )}
      </div>
      
      <div className="flex items-center space-x-4">
        <button onClick={handlePlayPause} className="text-white hover:text-blue-400 transition-colors flex-shrink-0">
          {isPlaying ? <PauseIcon className="w-8 h-8" /> : <PlayIcon className="w-8 h-8" />}
        </button>
        <div className="text-sm font-mono text-gray-400 w-10 text-right">{formatTime(currentTime)}</div>
        <input
          type="range"
          min="0"
          max={duration || 0}
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 accent-blue-500"
          disabled={!duration}
        />
        <div className="text-sm font-mono text-gray-400 w-10">{formatTime(duration)}</div>
      </div>
    </div>
  );
};

export default AudioPlayer;