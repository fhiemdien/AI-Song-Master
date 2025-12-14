
import React, { useState, useEffect, useCallback } from 'react';
import { AppStatus, MasteringStyle } from './types.ts';
import { getMasteringAdvice } from './services/geminiService.ts';
import { decodeAudioData, renderMasteredAudio, bufferToWav } from './utils/audioUtils.ts';
import FileUpload from './components/FileUpload.tsx';
import MasteringProgress from './components/MasteringProgress.tsx';
import MasteringResult from './components/MasteringResult.tsx';
import StudioDAW from './components/StudioDAW.tsx';
import SmartSplitter from './components/SmartSplitter.tsx';
import { SettingsIcon, LayersIcon } from './components/Icons.tsx';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [remixUrl, setRemixUrl] = useState<string | null>(null); // NEW: Store studio remix
  const [masteringReport, setMasteringReport] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  
  // State for the selected mastering style
  const [selectedStyle, setSelectedStyle] = useState<MasteringStyle>(MasteringStyle.NEUTRAL);
  const [recommendedStyle, setRecommendedStyle] = useState<MasteringStyle | null>(null);
  const [isProcessingDownload, setIsProcessingDownload] = useState(false);

  useEffect(() => {
    // This effect is the single source of truth for the audioUrl, derived from the file state.
    if (file) {
      const newUrl = URL.createObjectURL(file);
      setAudioUrl(newUrl);

      // Return a cleanup function to revoke the URL when the component unmounts or the file changes.
      return () => {
        URL.revokeObjectURL(newUrl);
      };
    } else {
      // If there is no file, ensure there is no audio URL.
      setAudioUrl(null);
    }
  }, [file]);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setRemixUrl(null); // Reset remix on new file
    setSelectedStyle(MasteringStyle.NEUTRAL); // Reset style on new file
    setRecommendedStyle(null);
  };

  const handleMaster = useCallback(async () => {
    if (!file) return;

    setStatus(AppStatus.ANALYZING);
    setError(null);

    try {
      // Simulate analysis time before calling API
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      setStatus(AppStatus.MASTERING);
      const fullReport = await getMasteringAdvice(file.name);
      
      // Parse the Recommendation
      let cleanReport = fullReport;
      let aiStyle: MasteringStyle | null = null;

      const recommendationRegex = /STYLE_RECOMMENDATION:\s*(.*)/i;
      const match = fullReport.match(recommendationRegex);

      if (match && match[1]) {
        const styleString = match[1].trim();
        // Find the matching enum value
        const foundStyle = Object.values(MasteringStyle).find(s => s.toLowerCase() === styleString.toLowerCase());
        
        if (foundStyle) {
            aiStyle = foundStyle;
            // Remove the recommendation line from the UI report
            cleanReport = fullReport.replace(recommendationRegex, '').trim();
        }
      }

      setMasteringReport(cleanReport);
      
      if (aiStyle) {
          setRecommendedStyle(aiStyle);
          setSelectedStyle(aiStyle); // Auto-select the recommended style
      } else {
          setSelectedStyle(MasteringStyle.NEUTRAL);
      }
      
      // Simulate final polish time
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setStatus(AppStatus.COMPLETE);
    } catch (e) {
      const err = e as Error;
      setError(err.message || 'An unknown error occurred.');
      setStatus(AppStatus.ERROR);
    }
  }, [file]);

  const handleEnterStudio = () => {
      setStatus(AppStatus.STUDIO);
  };

  const handleEnterSplitter = () => {
      setStatus(AppStatus.SPLITTER);
  };
  
  const handleExitStudio = (generatedRemixUrl?: string) => {
      if (generatedRemixUrl) {
          setRemixUrl(generatedRemixUrl);
      }
      setStatus(AppStatus.COMPLETE);
  };

  const handleExitSplitter = () => {
      // If we have a report, go to complete, else go to idle (or reset flow)
      if (masteringReport) {
          setStatus(AppStatus.COMPLETE);
      } else {
          setStatus(AppStatus.IDLE);
      }
  };

  const handleDownload = async (format: 'mp3' | 'wav', useRemix: boolean) => {
    if (!file) return;

    try {
      setIsProcessingDownload(true);
      let downloadUrl = '';
      let filename = '';

      // Get original name without extension
      const fileNameParts = file.name.split('.');
      if (fileNameParts.length > 1) fileNameParts.pop();
      const baseName = fileNameParts.join('.');

      // Determine Source URL (Original or Remix)
      const sourceUrl = useRemix && remixUrl ? remixUrl : audioUrl;
      const suffix = useRemix ? '_remix' : '';

      if (format === 'wav') {
        // FOR WAV: Perform REAL offline rendering
        // 1. Decode the SOURCE file (Original or Remix)
        const response = await fetch(sourceUrl!);
        const arrayBuffer = await response.arrayBuffer();
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const originalBuffer = await audioContext.decodeAudioData(arrayBuffer);
        
        // 2. Render with effects (Gain + Style)
        // We use 1.8 gain to match the "loudness" heard in the preview player
        const masteredBuffer = await renderMasteredAudio(originalBuffer, selectedStyle, 1.8);
        
        // 3. Convert to WAV Blob
        const wavBlob = bufferToWav(masteredBuffer);
        downloadUrl = URL.createObjectURL(wavBlob);
        filename = `${baseName}${suffix}_mastered_${selectedStyle.replace(/\s+/g, '_').toLowerCase()}.wav`;
      } else {
        if (sourceUrl) {
            downloadUrl = sourceUrl;
            filename = `${baseName}${suffix}_mastered.mp3`;
        }
      }

      if (downloadUrl) {
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up if we created a new blob URL
        if (format === 'wav') {
             URL.revokeObjectURL(downloadUrl);
        }
      }
    } catch (err) {
        console.error("Download failed", err);
        alert("Failed to process audio for download.");
    } finally {
        setIsProcessingDownload(false);
    }
  };

  const handleReset = () => {
    setStatus(AppStatus.IDLE);
    setFile(null);
    setRemixUrl(null);
    setMasteringReport('');
    setError(null);
    setSelectedStyle(MasteringStyle.NEUTRAL);
    setRecommendedStyle(null);
  };

  const renderContent = () => {
    switch (status) {
      case AppStatus.ANALYZING:
      case AppStatus.MASTERING:
        return <MasteringProgress />;
      
      case AppStatus.STUDIO:
        return <StudioDAW originalFile={file} onBack={handleExitStudio} />;

      case AppStatus.SPLITTER:
        return <SmartSplitter originalFile={file} onBack={handleExitSplitter} />;

      case AppStatus.COMPLETE:
        return (
          audioUrl && (
            <div className="flex flex-col w-full">
              <div className="flex justify-center gap-4 mb-4">
                  <button 
                    onClick={handleEnterStudio}
                    className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-6 py-3 rounded-lg font-bold shadow-lg transition-all transform hover:scale-105 border border-purple-400"
                  >
                      <SettingsIcon className="w-5 h-5" />
                      {remixUrl ? 'Edit Remix' : 'Open Remix Studio'}
                  </button>
                  <button 
                    onClick={handleEnterSplitter}
                    className="flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-3 rounded-lg font-bold shadow-lg transition-all transform hover:scale-105 border border-teal-400"
                  >
                      <LayersIcon className="w-5 h-5" />
                      Smart Splitter
                  </button>
              </div>
              <MasteringResult
                originalAudioUrl={audioUrl}
                remixAudioUrl={remixUrl} 
                masteredAudioUrl={audioUrl} // This prop acts as 'source' for the mastered player
                report={masteringReport}
                fileName={file?.name || 'mastered_track'}
                onDownload={handleDownload}
                onReset={handleReset}
                selectedStyle={selectedStyle}
                recommendedStyle={recommendedStyle}
                onStyleChange={setSelectedStyle}
                isProcessingDownload={isProcessingDownload}
              />
            </div>
          )
        );
      case AppStatus.ERROR:
        return (
            <div className="text-center bg-red-900/50 border border-red-500 p-8 rounded-lg">
                <h2 className="text-2xl font-bold text-red-400 mb-4">An Error Occurred</h2>
                <p className="text-red-300 mb-6">{error}</p>
                <button onClick={handleReset} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-colors">
                    Try Again
                </button>
            </div>
        )
      case AppStatus.IDLE:
      default:
        return (
          <div className="flex flex-col items-center space-y-8 w-full">
             <FileUpload
                onFileSelect={handleFileSelect}
                onMaster={handleMaster}
                isLoading={false}
            />
            {file && (
                <div className="flex gap-4">
                    <button 
                        onClick={handleEnterStudio}
                        className="bg-gray-800 hover:bg-gray-700 text-purple-400 border border-purple-500 font-bold py-2 px-6 rounded-lg transition-colors flex items-center gap-2"
                    >
                        <SettingsIcon className="w-5 h-5" />
                        Direct to Remix
                    </button>
                    <button 
                        onClick={handleEnterSplitter}
                        className="bg-gray-800 hover:bg-gray-700 text-teal-400 border border-teal-500 font-bold py-2 px-6 rounded-lg transition-colors flex items-center gap-2"
                    >
                        <LayersIcon className="w-5 h-5" />
                        Direct to Splitter
                    </button>
                </div>
            )}
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8">
        <header className="text-center mb-6">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
                    AI Song Master
                </span>
            </h1>
            {status !== AppStatus.STUDIO && status !== AppStatus.SPLITTER && (
                <p className="mt-3 text-lg text-gray-400 max-w-2xl mx-auto">
                    Professional Mastering & Anti-Fingerprint Layering
                </p>
            )}
        </header>
        <main className="w-full flex-grow flex flex-col items-center justify-center">
            {renderContent()}
        </main>
    </div>
  );
};

export default App;
