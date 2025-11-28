import React from 'react';

interface AudioVisualizerProps {
  volume: number; // 0 to 1
  isConnected: boolean;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ volume, isConnected }) => {
  // Use a few rings that pulse based on volume
  const scale = 1 + volume * 1.5; // Scale factor
  const opacity = 0.3 + volume * 0.7; // Brightness factor

  return (
    <div className="relative w-64 h-64 flex items-center justify-center">
        {/* Core */}
        <div 
            className={`w-32 h-32 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 transition-all duration-75 ease-out shadow-[0_0_40px_rgba(99,102,241,0.5)] z-10 ${isConnected ? 'animate-pulse-slow' : 'opacity-50 grayscale'}`}
            style={{ 
                transform: isConnected ? `scale(${1 + volume * 0.2})` : 'scale(1)' 
            }}
        />
        
        {/* Outer Ring 1 */}
        {isConnected && (
            <div 
                className="absolute w-40 h-40 rounded-full border-2 border-indigo-400/30 transition-all duration-75 ease-out"
                style={{ 
                    transform: `scale(${scale})`,
                    opacity: opacity * 0.6
                }}
            />
        )}
        
        {/* Outer Ring 2 */}
        {isConnected && (
            <div 
                className="absolute w-48 h-48 rounded-full border border-purple-400/20 transition-all duration-100 ease-out"
                style={{ 
                    transform: `scale(${scale * 1.2})`,
                    opacity: opacity * 0.4
                }}
            />
        )}

        {/* Status Indicator text if disconnected */}
        {!isConnected && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/50 font-medium">
                Offline
            </div>
        )}
    </div>
  );
};

export default AudioVisualizer;