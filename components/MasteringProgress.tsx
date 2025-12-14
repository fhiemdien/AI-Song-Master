
import React, { useEffect, useState } from 'react';

const steps = [
  "Analyzing frequency spectrum...",
  "Evaluating dynamic range...",
  "Checking stereo image...",
  "Optimizing for streaming platforms...",
  "Applying AI mastering chain...",
];

const MasteringProgress: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (currentStep < steps.length - 1) {
      const timer = setTimeout(() => {
        setCurrentStep(prev => prev + 1);
      }, 1500 + Math.random() * 1000); 
      return () => clearTimeout(timer);
    }
  }, [currentStep]);

  return (
    <div className="w-full max-w-2xl mx-auto bg-gray-800 p-8 rounded-lg border border-gray-700 text-center">
      <h2 className="text-2xl font-bold text-blue-400 mb-6">AI Mastering in Progress</h2>
      <div className="space-y-4">
        {steps.map((step, index) => (
          <div key={index} className="flex items-center justify-start transition-opacity duration-500" style={{ opacity: index <= currentStep ? 1 : 0.3 }}>
            <div className="w-8 h-8 mr-4">
              {index < currentStep ? (
                <svg className="w-8 h-8 text-green-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className={`w-8 h-8 text-blue-400 ${index === currentStep ? 'animate-spin' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
            </div>
            <p className="text-lg">{step}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MasteringProgress;
