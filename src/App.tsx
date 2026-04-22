import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Send, Globe, Shield, Zap, Settings, Download, Share2, MessageSquare, Plus, X } from 'lucide-react';
import { Waveform } from './components/Waveform';
import { useAudioRecorder } from './hooks/useAudioRecorder';
import { socketService } from './services/socketService';
import { FileUploader } from './components/FileUploader';

interface Message {
  text: string;
  isFinal: boolean;
  type: 'source' | 'translated';
}

function App() {
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('es');
  const [sourceMessages, setSourceMessages] = useState<Message[]>([]);
  const [translatedMessages, setTranslatedMessages] = useState<Message[]>([]);
  const [currentRoom] = useState('ROOM_123');
  const [showUpload, setShowUpload] = useState(false);

  const { isRecording, toggleRecording } = useAudioRecorder((chunk) => {
    socketService.sendAudioChunk(chunk);
  });

  useEffect(() => {
    socketService.joinRoom(currentRoom);

    const handleTranscript = (data: any) => {
      const { text, isFinal, type } = data;
      
      if (type === 'source') {
        updateMessages(setSourceMessages, text, isFinal);
      } else {
        updateMessages(setTranslatedMessages, text, isFinal);
      }
    };

    socketService.onTranscript(handleTranscript);
  }, [currentRoom]);

  const updateMessages = (setter: React.Dispatch<React.SetStateAction<Message[]>>, text: string, isFinal: boolean) => {
    setter(prev => {
      const lastMessage = prev[prev.length - 1];
      if (lastMessage && !lastMessage.isFinal) {
        const newMessages = [...prev];
        newMessages[newMessages.length - 1] = { text, isFinal, type: lastMessage.type };
        return newMessages;
      } else {
        return [...prev, { text, isFinal, type: 'source' }];
      }
    });
  };

  const handleToggleMic = () => {
    if (!isRecording) {
      socketService.startStream(currentRoom, sourceLang, targetLang);
    } else {
      socketService.stopStream();
    }
    toggleRecording();
  };

  const handleUploadComplete = (originalText: string, translatedText: string) => {
    setSourceMessages(prev => [...prev, { text: originalText, isFinal: true, type: 'source' }]);
    setTranslatedMessages(prev => [...prev, { text: translatedText, isFinal: true, type: 'translated' }]);
    setShowUpload(false);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-2 md:py-4 lg:h-screen min-h-svh flex flex-col relative lg:overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] -z-10 rounded-full"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-pink-600/10 blur-[120px] -z-10 rounded-full"></div>

      {/* Header */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 md:mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Zap className="text-white w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              JtsStream
            </h1>
            <p className="text-slate-500 text-sm font-medium">Real-time Hybrid Translation</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-900/50 px-4 py-2 rounded-xl border border-slate-800">
            <Shield className="w-4 h-4 text-emerald-500" />
            <span className="text-sm font-medium text-slate-300">Privacy: Local Mode</span>
          </div>
          <button className="p-3 bg-slate-900/50 hover:bg-slate-800 rounded-xl border border-slate-800 transition-colors">
            <Settings className="w-5 h-5 text-slate-400" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 mb-6 lg:overflow-hidden">
        
        {/* Input Block */}
        <section className="glass-panel flex flex-col overflow-hidden relative group">
          <div className="px-6 py-4 border-b border-white/5 flex justify-between items-center bg-white/5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/10 rounded-lg">
                <Mic className="w-5 h-5 text-indigo-400" />
              </div>
              <h2 className="font-semibold text-base md:text-lg text-slate-200">Input Stream</h2>
            </div>
            <select 
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="bg-slate-800 border-none rounded-lg text-sm px-3 py-1.5 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
            >
              <option value="en">English (US)</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="hi">Hindi</option>
              <option value="ar">Arabic</option>
            </select>
          </div>

          <div className="flex-1 px-4 py-2 md:px-6 md:py-3 overflow-y-auto custom-scrollbar flex flex-col gap-2">
            {sourceMessages.length === 0 && !isRecording && (
              <div className="h-full flex flex-col items-center justify-center opacity-30 gap-4">
                <div className="p-6 bg-slate-800/50 rounded-full border-2 border-dashed border-slate-700">
                  <Mic className="w-12 h-12" />
                </div>
                <p className="text-sm md:text-base font-medium text-center max-w-[220px]">Start speaking to see the live transcription here</p>
              </div>
            )}
            {sourceMessages.map((msg, idx) => (
              <div 
                key={idx} 
                className={`px-5 py-3 rounded-2xl text-slate-200 text-base md:text-lg font-medium leading-relaxed max-w-[90%] ${
                  msg.isFinal ? 'bg-indigo-600/10 border border-indigo-500/20 shadow-lg shadow-indigo-500/5' : 'bg-white/5 border border-white/10 animate-pulse'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="p-4 md:p-6 bg-slate-900/30 border-t border-white/5 space-y-3">
            <div className="waveform-container flex items-center justify-center group-hover:border-indigo-500/30 transition-colors">
              {isRecording ? (
                <Waveform isRecording={isRecording} />
              ) : (
                <p className="text-slate-500 text-[11px] md:text-xs font-semibold uppercase tracking-widest">
                  Microphone Ready
                </p>
              )}
            </div>
            
            <div className="flex gap-4">
              <button 
                onClick={handleToggleMic}
                className={`flex-1 ${isRecording ? 'bg-red-500 hover:bg-red-400 font-bold' : 'btn-primary font-bold'} py-4 rounded-2xl transition-all shadow-xl flex items-center justify-center gap-3`}
              >
                {isRecording ? (
                  <>
                    <MicOff className="w-6 h-6" /> Stop Recording
                  </>
                ) : (
                  <>
                    <Mic className="w-6 h-6" /> Start Live Audio
                  </>
                )}
              </button>
              <div className="flex gap-2">
                <button 
                  onClick={() => setShowUpload(true)}
                  className="p-4 bg-slate-800 hover:bg-slate-700 rounded-2xl border border-slate-700 transition-all active:scale-95"
                >
                  <Plus className="w-6 h-6 text-slate-300" />
                </button>
                <button className="p-4 bg-indigo-600/20 hover:bg-indigo-600/30 rounded-2xl border border-indigo-500/30 transition-all active:scale-95">
                  <Send className="w-6 h-6 text-indigo-400" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Output Block */}
        <section className="glass-panel flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5 flex justify-between items-center bg-white/5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-pink-500/10 rounded-lg">
                <Globe className="w-5 h-5 text-pink-400" />
              </div>
              <h2 className="font-semibold text-lg text-slate-200">Translated Stream</h2>
            </div>
            <select 
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="bg-slate-800 border-none rounded-lg text-sm px-3 py-1.5 focus:ring-2 focus:ring-pink-500 transition-all outline-none"
            >
              <option value="es">Spanish</option>
              <option value="en">English (US)</option>
              <option value="fr">French</option>
              <option value="hi">Hindi</option>
              <option value="ar">Arabic</option>
            </select>
          </div>

          <div className="flex-1 px-4 py-2 md:px-6 md:py-3 overflow-y-auto custom-scrollbar flex flex-col gap-2">
            {translatedMessages.length === 0 && !isRecording && (
              <div className="h-full flex flex-col items-center justify-center opacity-30 gap-4">
                <div className="p-6 bg-slate-800/50 rounded-full border-2 border-dashed border-slate-700">
                  <Globe className="w-12 h-12" />
                </div>
                <p className="text-sm md:text-base font-medium text-center max-w-[220px]">Translations will appear here instantly</p>
              </div>
            )}
            {translatedMessages.map((msg, idx) => (
              <div 
                key={idx} 
                className="bg-pink-600/10 border border-pink-500/20 px-5 py-3 rounded-2xl text-slate-200 text-base md:text-lg font-medium leading-relaxed max-w-[90%] self-end shadow-lg shadow-pink-500/5"
              >
                {msg.text}
              </div>
            ))}
          </div>

          <div className="p-4 md:p-6 bg-slate-900/30 border-t border-white/5 flex justify-between gap-4">
            <div className="flex gap-1.5">
              <button className="p-3 hover:bg-slate-800 rounded-xl transition-colors text-slate-400" title="Quick Copy">
                <Share2 className="w-5 h-5" />
              </button>
              <button className="p-3 hover:bg-slate-800 rounded-xl transition-colors text-slate-400" title="Download Audio">
                <Download className="w-5 h-5" />
              </button>
            </div>
            <button className="btn-secondary py-3 px-4 md:px-8 rounded-2xl flex items-center gap-2 md:gap-3 shadow-lg shadow-pink-600/20 whitespace-nowrap">
              <MessageSquare className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm md:text-base">Quick Reply</span>
            </button>
          </div>
        </section>

      </main>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-lg glass-panel p-8 relative">
            <button 
              onClick={() => setShowUpload(false)}
              className="absolute top-4 right-4 p-2 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>
            <h3 className="text-xl font-bold text-white mb-2">Upload Content</h3>
            <p className="text-slate-400 text-sm mb-6">Import audio, video or documents to translate them instantly.</p>
            <FileUploader 
              sourceLang={sourceLang}
              targetLang={targetLang}
              onUploadComplete={handleUploadComplete}
            />
            <button 
              onClick={() => setShowUpload(false)}
              className="w-full mt-6 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl font-semibold transition-all"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Footer Info */}
      <footer className="flex flex-col sm:flex-row justify-between items-center gap-2 text-slate-500 text-[10px] md:text-xs font-medium uppercase tracking-widest pb-2">
        <div className="flex flex-wrap justify-center gap-4 md:gap-6">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            System Online
          </div>
          <div className="flex items-center gap-2">
            <Zap className="w-3 h-3 text-amber-500" />
            Latency: 42ms
          </div>
        </div>
        <div className="text-center sm:text-right">
          v1.0.0-beta • Hybrid AI Engine
        </div>
      </footer>

    </div>
  );
}

export default App;
