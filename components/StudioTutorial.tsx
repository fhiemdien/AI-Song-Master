
import React from 'react';

interface StudioTutorialProps {
  onClose: () => void;
}

const StudioTutorial: React.FC<StudioTutorialProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-gray-800 rounded-xl border border-gray-700 shadow-2xl max-w-lg w-full overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 flex justify-between items-center">
          <h3 className="text-xl font-bold text-white">Anti-Fingerprint Remix Guide</h3>
          <button onClick={onClose} className="text-white hover:text-gray-200 font-bold text-xl">&times;</button>
        </div>
        
        <div className="p-6 space-y-6 overflow-y-auto max-h-[70vh]">
          
          <section>
            <h4 className="text-lg font-bold text-blue-400 mb-2">1. The Strategy</h4>
            <p className="text-gray-300 text-sm">
              Streaming platforms recognize songs by their "Audio Fingerprint". To bypass this, we add new layers (Drums & Synth) to change the waveform slightly without ruining the original song.
            </p>
          </section>

          <section className="bg-gray-900/50 p-4 rounded-lg border border-gray-700">
            <h4 className="text-lg font-bold text-green-400 mb-3">2. The "Golden Formula"</h4>
            <p className="text-gray-400 text-xs mb-3">
              Use this pattern in the <strong>Drum Sequencer</strong> grid (16 steps). It works for almost any House, Pop, or EDM track.
            </p>

            <div className="space-y-3">
              {/* Kick Guide */}
              <div className="flex items-center justify-between">
                <span className="font-bold w-16 text-blue-400">KICK</span>
                <div className="flex-1 grid grid-cols-16 gap-0.5">
                  {Array(16).fill(0).map((_, i) => (
                    <div key={i} className={`h-4 w-full rounded-sm ${[0, 4, 8, 12].includes(i) ? 'bg-blue-500' : 'bg-gray-700'}`}></div>
                  ))}
                </div>
              </div>
              <p className="text-[10px] text-gray-500 text-right">Steps: 1, 5, 9, 13</p>

              {/* Snare Guide */}
              <div className="flex items-center justify-between">
                <span className="font-bold w-16 text-red-400">SNARE</span>
                <div className="flex-1 grid grid-cols-16 gap-0.5">
                  {Array(16).fill(0).map((_, i) => (
                    <div key={i} className={`h-4 w-full rounded-sm ${[4, 12].includes(i) ? 'bg-red-500' : 'bg-gray-700'}`}></div>
                  ))}
                </div>
              </div>
              <p className="text-[10px] text-gray-500 text-right">Steps: 5, 13</p>

              {/* Hi-Hat Guide */}
              <div className="flex items-center justify-between">
                <span className="font-bold w-16 text-yellow-400">HI-HAT</span>
                <div className="flex-1 grid grid-cols-16 gap-0.5">
                  {Array(16).fill(0).map((_, i) => (
                    <div key={i} className={`h-4 w-full rounded-sm ${[2, 6, 10, 14].includes(i) ? 'bg-yellow-500' : 'bg-gray-700'}`}></div>
                  ))}
                </div>
              </div>
              <p className="text-[10px] text-gray-500 text-right">Steps: 3, 7, 11, 15</p>
            </div>
          </section>

          <section>
            <h4 className="text-lg font-bold text-purple-400 mb-2">3. Mixing (Important!)</h4>
            <ul className="list-disc pl-5 text-gray-300 text-sm space-y-1">
              <li>Use the slider at the bottom to lower the <strong>DRUMS</strong> volume to around <strong>30-40%</strong>.</li>
              <li>The drums should be a "ghost" layer—felt but not overpowering.</li>
              <li>Add a little bit of <strong>Reverb</strong> (10-20%) to blend it all together.</li>
            </ul>
          </section>
        </div>

        <div className="p-4 bg-gray-800 border-t border-gray-700">
          <button onClick={onClose} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-colors">
            Got it, Let's Remix!
          </button>
        </div>
      </div>
    </div>
  );
};

export default StudioTutorial;
