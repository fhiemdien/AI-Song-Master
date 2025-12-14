import React, { useCallback, useState } from 'react';
import { UploadIcon, MusicIcon } from './Icons.tsx';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  onMaster: () => void;
  isLoading: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, onMaster, isLoading }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (files: FileList | null) => {
    if (files && files.length > 0) {
      const audioFile = files[0];
      if (audioFile.type.startsWith('audio/')) {
        setFile(audioFile);
        onFileSelect(audioFile);
      } else {
        alert('Please upload a valid audio file.');
      }
    }
  };

  const onDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    handleFileChange(event.dataTransfer.files);
  }, []);

  const onDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  }, []);

  const onDragEnter = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto">
      {!file ? (
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          className={`relative flex flex-col items-center justify-center w-full p-12 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300 ${isDragging ? 'border-blue-500 bg-gray-700' : 'border-gray-600 hover:border-gray-500 bg-gray-800'}`}
        >
          <UploadIcon className="w-16 h-16 text-gray-500 mb-4" />
          <p className="text-lg text-gray-400">
            <span className="font-semibold text-blue-400">Click to upload</span> or drag and drop your song
          </p>
          <p className="text-sm text-gray-500">WAV, MP3, FLAC, or other audio formats</p>
          <input
            type="file"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            accept="audio/*"
            onChange={(e) => handleFileChange(e.target.files)}
          />
        </div>
      ) : (
        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 flex flex-col items-center space-y-4">
            <div className="flex items-center text-lg">
                <MusicIcon className="w-6 h-6 mr-3 text-blue-400"/>
                <span className="font-mono">{file.name}</span>
            </div>
            <button
                onClick={onMaster}
                disabled={isLoading}
                className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 flex items-center justify-center"
            >
                {isLoading ? (
                    <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing...
                    </>
                ) : (
                    'Master My Song'
                )}
            </button>
        </div>
      )}
    </div>
  );
};

export default FileUpload;