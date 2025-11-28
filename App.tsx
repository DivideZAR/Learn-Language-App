import React, { useState } from 'react';
import { ConnectionState } from './types';
import { useGeminiLive } from './hooks/useGeminiLive';
import AudioVisualizer from './components/AudioVisualizer';
import Transcript from './components/Transcript';
import { Mic, MicOff, Phone, PhoneOff, Settings, Info } from 'lucide-react';

const App: React.FC = () => {
  const { connect, disconnect, connectionState, messages, volume } = useGeminiLive();
  const [showInfo, setShowInfo] = useState(false);

  const isConnected = connectionState === ConnectionState.CONNECTED;
  const isConnecting = connectionState === ConnectionState.CONNECTING;

  const handleToggleConnection = () => {
    if (isConnected || isConnecting) {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col md:flex-row overflow-hidden">
      
      {/* Sidebar / Transcript Area */}
      <div className="w-full md:w-1/3 lg:w-1/4 bg-slate-800/50 border-r border-slate-700 flex flex-col h-[40vh] md:h-screen order-2 md:order-1">
        <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800/80 backdrop-blur-sm sticky top-0 z-20">
            <h2 className="font-semibold text-slate-200 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                Transcript
            </h2>
            <button onClick={() => setShowInfo(!showInfo)} className="p-2 hover:bg-slate-700 rounded-full text-slate-400 transition-colors">
                <Info size={18} />
            </button>
        </div>
        <div className="flex-1 overflow-hidden relative">
            <Transcript messages={messages} />
        </div>
      </div>

      {/* Main Interaction Area */}
      <div className="flex-1 flex flex-col relative order-1 md:order-2 h-[60vh] md:h-screen">
        
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-10 pointer-events-none">
            <div className="pointer-events-auto">
                <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
                    Clara
                </h1>
                <p className="text-slate-400 text-sm">AI Language Tutor</p>
            </div>
            <div className={`pointer-events-auto px-3 py-1 rounded-full text-xs font-medium border ${
                isConnected 
                    ? 'bg-green-500/10 border-green-500/30 text-green-400' 
                    : isConnecting 
                        ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'
                        : 'bg-slate-700/50 border-slate-600 text-slate-400'
            }`}>
                {connectionState === ConnectionState.CONNECTED ? 'Live' : connectionState === ConnectionState.CONNECTING ? 'Connecting...' : 'Ready'}
            </div>
        </div>

        {/* Center Stage */}
        <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="mb-12">
                 <AudioVisualizer volume={volume} isConnected={isConnected} />
            </div>

            <div className="text-center max-w-md space-y-2">
                {!isConnected && !isConnecting && (
                    <p className="text-slate-400 text-lg">
                        "Hi! I'm Clara. Click the button below to start practicing a new language with me."
                    </p>
                )}
                {isConnecting && (
                     <p className="text-indigo-300 animate-pulse">Establishing secure connection...</p>
                )}
                {isConnected && (
                    <p className="text-indigo-200 font-light">
                        Listening...
                    </p>
                )}
            </div>
        </div>

        {/* Control Bar */}
        <div className="p-8 flex justify-center items-center gap-6 pb-12">
            <button 
                onClick={handleToggleConnection}
                disabled={isConnecting}
                className={`
                    relative group flex items-center justify-center w-20 h-20 rounded-full shadow-2xl transition-all duration-300 transform hover:scale-105
                    ${isConnected 
                        ? 'bg-red-500 hover:bg-red-600 shadow-red-900/20' 
                        : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/20'
                    }
                    ${isConnecting ? 'opacity-70 cursor-wait' : ''}
                `}
            >
                {isConnected ? (
                    <PhoneOff size={32} className="text-white fill-current" />
                ) : (
                    <Phone size={32} className="text-white fill-current ml-1" />
                )}
                
                {/* Ring animation for start button */}
                {!isConnected && !isConnecting && (
                    <span className="absolute -inset-1 rounded-full border-2 border-indigo-500/30 animate-ping pointer-events-none"></span>
                )}
            </button>
        </div>

        {/* Info Modal/Overlay */}
        {showInfo && (
            <div className="absolute inset-0 z-50 bg-slate-900/90 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
                    <h3 className="text-xl font-bold mb-4 text-white">About Clara</h3>
                    <p className="text-slate-300 mb-4 text-sm leading-relaxed">
                        Clara is powered by Google's Gemini 2.5 Live API. She can understand and speak multiple languages in real-time.
                    </p>
                    <ul className="text-slate-400 text-sm space-y-2 mb-6 list-disc list-inside">
                        <li>Real-time voice conversation</li>
                        <li>Instant transcription</li>
                        <li>Adaptive language levels</li>
                    </ul>
                    <button 
                        onClick={() => setShowInfo(false)}
                        className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        )}

      </div>
    </div>
  );
};

export default App;