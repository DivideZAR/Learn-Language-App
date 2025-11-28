import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { ConnectionState, Message } from '../types';
import { createPcmBlob, decodeAudio, decodeAudioData } from '../utils/audioUtils';

// Helper to generate unique IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

export const useGeminiLive = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [messages, setMessages] = useState<Message[]>([]);
  const [volume, setVolume] = useState(0); // For visualizer (0-1)

  // Audio Contexts and Nodes
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Session Management
  const sessionRef = useRef<Promise<any> | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  
  // Transcription Buffers
  const currentInputTranscription = useRef('');
  const currentOutputTranscription = useRef('');

  const connect = useCallback(async () => {
    if (!process.env.API_KEY) {
      console.error("API Key not found");
      setConnectionState(ConnectionState.ERROR);
      return;
    }

    setConnectionState(ConnectionState.CONNECTING);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Initialize Audio Contexts
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      // Output setup (Analayzer for visualizer)
      outputNodeRef.current = outputAudioContextRef.current.createGain();
      analyserRef.current = outputAudioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      outputNodeRef.current.connect(analyserRef.current);
      analyserRef.current.connect(outputAudioContextRef.current.destination);

      // Start Input Stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const config = {
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }, // 'Kore' is a good female voice option
          },
          systemInstruction: `You are Clara, a 24-year-old female language learning partner. 
          You are cheerful, patient, and helpful. 
          Your goal is to help the user practice conversational skills. 
          You can speak any language the user wants to practice, but start in English if not specified.
          Correct grammar mistakes gently and encourage the user. 
          Keep responses concise and natural, like a real conversation.`,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      };

      const sessionPromise = ai.live.connect({
        model: config.model,
        config: config.config,
        callbacks: {
          onopen: () => {
            setConnectionState(ConnectionState.CONNECTED);
            
            // Setup Input Processing
            if (!inputAudioContextRef.current) return;
            
            const source = inputAudioContextRef.current.createMediaStreamSource(stream);
            inputSourceRef.current = source;
            
            // Use ScriptProcessor for raw PCM capture (as per guide)
            const processor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              
              // Calculate volume for visualizer from input when user is speaking
              let sum = 0;
              for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
              const rms = Math.sqrt(sum / inputData.length);
              // We'll update volume state in a rAF loop elsewhere or just here sparsely
              // For simplicity, we just set it here, though rAF is smoother.
              // setVolume(Math.min(1, rms * 5)); // Handled by visualizer loop for output, but mixed approach is tricky.
              // Let's rely on the output analyser for the AI voice and maybe a separate one for user?
              // For now, let's just send data.
              
              sessionPromise.then((session: any) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(processor);
            processor.connect(inputAudioContextRef.current.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
             // Handle Transcripts
             if (message.serverContent?.outputTranscription) {
                currentOutputTranscription.current += message.serverContent.outputTranscription.text;
             } else if (message.serverContent?.inputTranscription) {
                currentInputTranscription.current += message.serverContent.inputTranscription.text;
             }

             if (message.serverContent?.turnComplete) {
                const userText = currentInputTranscription.current;
                const modelText = currentOutputTranscription.current;

                if (userText.trim()) {
                    setMessages(prev => [...prev, { id: generateId(), role: 'user', text: userText, timestamp: new Date() }]);
                }
                if (modelText.trim()) {
                    setMessages(prev => [...prev, { id: generateId(), role: 'model', text: modelText, timestamp: new Date() }]);
                }
                
                currentInputTranscription.current = '';
                currentOutputTranscription.current = '';
             }

            // Handle Audio Output
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current && outputNodeRef.current) {
               const ctx = outputAudioContextRef.current;
               const audioData = decodeAudio(base64Audio);
               const audioBuffer = await decodeAudioData(audioData, ctx, 24000, 1);
               
               // Schedule
               nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
               
               const source = ctx.createBufferSource();
               source.buffer = audioBuffer;
               source.connect(outputNodeRef.current);
               
               source.addEventListener('ended', () => {
                 sourcesRef.current.delete(source);
               });
               
               source.start(nextStartTimeRef.current);
               nextStartTimeRef.current += audioBuffer.duration;
               sourcesRef.current.add(source);
            }
            
            // Handle Interruption
             const interrupted = message.serverContent?.interrupted;
             if (interrupted) {
                sourcesRef.current.forEach(s => s.stop());
                sourcesRef.current.clear();
                nextStartTimeRef.current = 0;
                currentOutputTranscription.current = ''; // clear partial
             }
          },
          onclose: () => {
            setConnectionState(ConnectionState.DISCONNECTED);
          },
          onerror: (err) => {
            console.error("Gemini Live Error:", err);
            setConnectionState(ConnectionState.ERROR);
          }
        }
      });
      
      sessionRef.current = sessionPromise;

    } catch (error) {
      console.error("Connection failed:", error);
      setConnectionState(ConnectionState.ERROR);
    }
  }, []);

  const disconnect = useCallback(() => {
     if (sessionRef.current) {
        sessionRef.current.then((session: any) => session.close());
     }
     
     // Cleanup Audio
     inputSourceRef.current?.disconnect();
     processorRef.current?.disconnect();
     inputAudioContextRef.current?.close();
     outputAudioContextRef.current?.close();
     
     sourcesRef.current.forEach(s => s.stop());
     sourcesRef.current.clear();
     
     setConnectionState(ConnectionState.DISCONNECTED);
     setMessages([]); // Optional: clear history on disconnect
  }, []);

  // Visualizer Loop
  useEffect(() => {
    let animationFrameId: number;
    
    const updateVolume = () => {
        if (analyserRef.current) {
            const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
            analyserRef.current.getByteFrequencyData(dataArray);
            
            // Calculate average
            let sum = 0;
            for(const a of dataArray) sum += a;
            const avg = sum / dataArray.length;
            
            // Normalize roughly 0-1
            setVolume(avg / 128); 
        }
        animationFrameId = requestAnimationFrame(updateVolume);
    };
    
    updateVolume();
    
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return {
    connect,
    disconnect,
    connectionState,
    messages,
    volume
  };
};