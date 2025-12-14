
import React, { useState } from 'react';
import AudioPlayer from './AudioPlayer.tsx';
import { DownloadIcon, RetryIcon } from './Icons.tsx';
import { MasteringStyle } from '../types.ts';

interface MasteringResultProps {
  originalAudioUrl: string;
  remixAudioUrl: string | null;
  masteredAudioUrl: string; // Kept for interface compatibility, but we rely on source toggle
  report: string;
  fileName: string;
  onDownload: (format: 'mp3' | 'wav', useRemix: boolean) => void;
  onReset: () => void;
  selectedStyle: MasteringStyle;
  recommendedStyle: MasteringStyle | null;
  onStyleChange: (style: MasteringStyle) => void;
  isProcessingDownload: boolean;
}

const MasteringResult: React.FC<MasteringResultProps> = ({ 
  originalAudioUrl, 
  remixAudioUrl,
  report, 
  fileName, 
  onDownload, 
  onReset,
  selectedStyle,
  recommendedStyle,
  onStyleChange,
  isProcessingDownload
}) => {
  const [useRemix, setUseRemix] = useState(false);

  // Auto-switch to Remix if available when component mounts or updates
  React.useEffect(() => {
      if (remixAudioUrl) {
          setUseRemix(true);
      }
  }, [remixAudioUrl]);

  const activeSourceUrl = useRemix && remixAudioUrl ? remixAudioUrl : originalAudioUrl;

  const styles = [
    { id: MasteringStyle.NEUTRAL, label: 'Balanced', desc: 'Natural & Clear' },
    { id: MasteringStyle.WARM_TAPE, label: 'Warm Tape', desc: 'Vintage Analog Vibe' },
    { id: MasteringStyle.BRIGHT_POP, label: 'Bright Pop', desc: 'Modern & Punchy' },
    { id: MasteringStyle.BASS_BOOST, label: 'Bass Boost', desc: 'Heavy Low-End' },
    { id: MasteringStyle.CRISP_VOCAL, label: 'Crisp Vocal', desc: 'Vocal Forward' },
    { id: MasteringStyle.LO_FI, label: 'Lo-Fi Radio', desc: 'Retro & Crunchy' },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto animate-fade-in pb-10">
      <h2 className="text-3xl font-bold text-center mb-8">Mastering Complete!</h2>
      
      <div className="grid md:grid-cols-2 gap-8 mb-8">
        {/* Players Column */}
        <div className="space-y-6">
          
          {/* SOURCE TOGGLE */}
          <div className="flex bg-gray-800 rounded-lg p-1 border border-gray-700">
              <button 
                  onClick={() => setUseRemix(false)}
                  className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${!useRemix ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
              >
                  Original Track
              </button>
              <button 
                  onClick={() => setUseRemix(true)}
                  disabled={!remixAudioUrl}
                  className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${useRemix ? 'bg-purple-600 text-white shadow-md' : 'text-gray-400 hover:text-white'} disabled:opacity-30 disabled:cursor-not-allowed`}
              >
                  Studio Remix {remixAudioUrl && '✨'}
              </button>
          </div>

          <AudioPlayer 
            src={activeSourceUrl} 
            title={useRemix ? "Studio Remix (Raw)" : "Original Mix"} 
          />
          
          <div className="border-l-4 border-blue-500 pl-4 py-2 bg-blue-900/20 rounded-r-lg transition-all duration-500">
            <AudioPlayer 
              src={activeSourceUrl} 
              title={useRemix ? "Final Mastered Remix" : "Final Mastered Track"}
              gain={1.8} 
              style={selectedStyle}
            />
          </div>

          {/* Style Selectors */}
          <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
             <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Select Mastering Style (Layer)</h4>
             <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
               {styles.map((s) => {
                 const isRecommended = recommendedStyle === s.id;
                 const isSelected = selectedStyle === s.id;
                 
                 return (
                   <button
                      key={s.id}
                      onClick={() => onStyleChange(s.id)}
                      className={`relative p-2 rounded-md text-left transition-all duration-200 border ${
                        isSelected
                        ? 'bg-blue-600 border-blue-500 shadow-lg scale-105 ring-1 ring-blue-400 z-10' 
                        : 'bg-gray-700 border-gray-600 hover:bg-gray-600 hover:border-gray-500'
                      } ${isRecommended && !isSelected ? 'border-yellow-500/50' : ''}`}
                   >
                     {isRecommended && (
                        <div className="absolute -top-2 -right-2 bg-yellow-500 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm animate-pulse z-20">
                            ✨ AI Pick
                        </div>
                     )}
                     <div className="font-bold text-sm text-white">{s.label}</div>
                     <div className={`text-xs ${isSelected ? 'text-blue-100' : 'text-gray-400'}`}>{s.desc}</div>
                   </button>
                 );
               })}
             </div>
          </div>
        </div>

        {/* Report Column */}
        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 flex flex-col h-full">
          <h3 className="text-xl font-bold text-blue-400 mb-4 border-b border-gray-600 pb-2">AI Mastering Report</h3>
          <pre className="text-gray-300 whitespace-pre-wrap font-sans text-sm leading-relaxed overflow-y-auto custom-scrollbar flex-grow max-h-[500px]">{report}</pre>
        </div>
      </div>
      
      {/* Action Buttons */}
      <div className="mt-8 bg-gray-800 p-6 rounded-lg border border-gray-700 shadow-xl">
        <h3 className="text-xl font-bold text-center text-white mb-6">
            Download {useRemix ? 'Remix' : 'Master'}
        </h3>
        <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
          <button
            onClick={() => onDownload('mp3', useRemix)}
            disabled={isProcessingDownload}
            className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <DownloadIcon className="w-5 h-5 group-hover:animate-bounce" />
            <div className="flex flex-col items-start">
                <span>Download MP3</span>
                <span className="text-[10px] font-normal opacity-90">Optimized for Streaming</span>
            </div>
          </button>

          <button
            onClick={() => onDownload('wav', useRemix)}
            disabled={isProcessingDownload}
            className="w-full sm:w-auto bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessingDownload ? (
               <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
               </svg>
            ) : (
              <DownloadIcon className="w-5 h-5 group-hover:animate-bounce" />
            )}
            <div className="flex flex-col items-start">
                <span>{isProcessingDownload ? 'Rendering...' : 'Download WAV'}</span>
                <span className="text-[10px] font-normal opacity-90">High Quality (Lossless)</span>
            </div>
          </button>

          <div className="w-px h-10 bg-gray-600 hidden sm:block mx-2"></div>

          <button
            onClick={onReset}
            disabled={isProcessingDownload}
            className="w-full sm:w-auto bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RetryIcon className="w-5 h-5" />
            New Project
          </button>
        </div>
      </div>
    </div>
  );
};

export default MasteringResult;
