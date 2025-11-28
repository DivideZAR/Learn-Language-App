import React, { useEffect, useRef } from 'react';
import { Message } from '../types';

interface TranscriptProps {
  messages: Message[];
}

const Transcript: React.FC<TranscriptProps> = ({ messages }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-slate-500 italic">
        Start speaking to see the transcript...
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-4 p-4 overflow-y-auto h-full scrollbar-hide" ref={scrollRef}>
      {messages.map((msg) => (
        <div 
            key={msg.id} 
            className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'}`}
        >
            <span className="text-xs text-slate-400 mb-1 capitalize">{msg.role === 'model' ? 'Clara' : 'You'}</span>
            <div 
                className={`px-4 py-2 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-br-none' 
                        : 'bg-slate-700 text-slate-100 rounded-bl-none border border-slate-600'
                }`}
            >
                {msg.text}
            </div>
        </div>
      ))}
    </div>
  );
};

export default Transcript;