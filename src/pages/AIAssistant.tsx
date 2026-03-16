import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Image as ImageIcon, 
  Video, 
  Bot, 
  User, 
  Loader2, 
  Key, 
  Star, 
  Sparkles, 
  ChevronRight, 
  Zap, 
  Layers, 
  Cpu,
  Maximize2,
  Settings2,
  Clock,
  Gauge,
  Move,
  Plus,
  X,
  ChevronDown,
  Monitor,
  Upload,
  LogIn
} from 'lucide-react';
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import { useTranslation } from '../contexts/TranslationContext';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, increment, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

// Polyfill for window.aistudio
declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey?: () => Promise<boolean>;
      openSelectKey?: () => Promise<void>;
    };
  }
}

type Message = {
  id: string;
  role: 'user' | 'model';
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  isLoading?: boolean;
  loadingText?: string;
};

export default function AIAssistant() {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasKey, setHasKey] = useState(true);
  const [mode, setMode] = useState<'image' | 'video'>('video');
  const [showDirectorPanel, setShowDirectorPanel] = useState(true);
  const [showCameraMovement, setShowCameraMovement] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  // Settings
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [resolution, setResolution] = useState('1080p');
  const [duration, setDuration] = useState(7);
  const [movement, setMovement] = useState('Auto');
  const [startFrame, setStartFrame] = useState<string | null>(null);
  const [endFrame, setEndFrame] = useState<string | null>(null);
  const [useSearch, setUseSearch] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (u) {
        // Ensure user exists in Firestore
        const userRef = doc(db, 'users', u.uid);
        getDoc(userRef).then(docSnap => {
          if (!docSnap.exists()) {
            setDoc(userRef, {
              name: u.displayName || 'Anonymous',
              email: u.email,
              photoURL: u.photoURL,
              timeSpent: 0,
              videosGenerated: 0,
              lastActive: new Date()
            });
          }
        });
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        const keySelected = await window.aistudio.hasSelectedApiKey();
        setHasKey(keySelected);
      }
    };
    checkKey();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleSelectKey = async () => {
    if (window.aistudio && window.aistudio.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasKey(true);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getApiKey = () => {
    try {
      // @ts-ignore
      if (typeof process !== 'undefined' && process.env && process.env.API_KEY) return process.env.API_KEY;
      // @ts-ignore
      if (typeof process !== 'undefined' && process.env && process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
      // @ts-ignore
      if (import.meta.env && import.meta.env.VITE_API_KEY) return import.meta.env.VITE_API_KEY;
    } catch (e) {}
    return '';
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'start' | 'end') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'start') setStartFrame(reader.result as string);
        else setEndFrame(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isGenerating || !user) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsGenerating(true);

      try {
        const apiKey = getApiKey();
        const ai = new GoogleGenAI({ apiKey });

        const loadingId = Date.now().toString();
        setMessages(prev => [...prev, { 
          id: loadingId, 
          role: 'model', 
          isLoading: true, 
          loadingText: mode === 'image' ? 'Synthesizing pixels...' : 'Rendering cinematic sequence...' 
        }]);

        if (mode === 'image') {
          const imageResponse = await ai.models.generateContent({
            model: useSearch ? 'gemini-3.1-flash-image-preview' : 'gemini-2.5-flash-image',
            contents: userMsg.text!,
            config: {
              tools: useSearch ? [{ googleSearch: {} }] : undefined
            }
          });
          
          let imageUrl = '';
          for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
              imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
              break;
            }
          }

          // Save to Firestore and Storage
          if (imageUrl && user) {
            try {
              // For images, we can store the base64 or upload to storage. 
              // Uploading to storage is better for persistence.
              const response = await fetch(imageUrl);
              const blob = await response.blob();
              const storageRef = ref(storage, `generations/${user.uid}/${Date.now()}.png`);
              await uploadBytes(storageRef, blob);
              const permanentUrl = await getDownloadURL(storageRef);

              await addDoc(collection(db, 'user_generations'), {
                userId: user.uid,
                type: 'image',
                url: permanentUrl,
                prompt: userMsg.text,
                createdAt: serverTimestamp()
              });
              imageUrl = permanentUrl;
            } catch (e) {
              console.error("Error saving image:", e);
            }
          }

          setMessages(prev => prev.map(m => m.id === loadingId ? { id: loadingId, role: 'model', imageUrl, text: "Generation complete." } : m));
        } else {
          // Video generation with parameters
          console.log("Starting video generation with prompt:", userMsg.text);
          console.log("Config:", { resolution, aspectRatio, duration });

          let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: userMsg.text!,
            image: startFrame ? {
              imageBytes: startFrame.split(',')[1],
              mimeType: 'image/png'
            } : undefined,
            config: { 
              numberOfVideos: 1, 
              resolution: resolution as any, 
              aspectRatio: aspectRatio as any
            }
          });

          while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await ai.operations.getVideosOperation({ operation: operation });
            console.log("Polling operation status:", operation.done ? "Done" : "In Progress");
          }

          if (operation.error) {
            throw new Error(String(operation.error.message) || "Video generation failed.");
          }

          const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
          if (downloadLink) {
            console.log("Video generated, downloading from:", downloadLink);
            const videoRes = await fetch(downloadLink, { 
              method: 'GET', 
              headers: { 'x-goog-api-key': apiKey } 
            });
            
            if (!videoRes.ok) {
              throw new Error(`Failed to download video: ${videoRes.statusText}`);
            }

            const blob = await videoRes.blob();
            const videoUrl = URL.createObjectURL(blob);

            // Save to Storage and Firestore
            let permanentVideoUrl = '';
            try {
              const storageRef = ref(storage, `generations/${user.uid}/${Date.now()}.mp4`);
              await uploadBytes(storageRef, blob);
              permanentVideoUrl = await getDownloadURL(storageRef);

              await addDoc(collection(db, 'user_generations'), {
                userId: user.uid,
                type: 'video',
                url: permanentVideoUrl,
                prompt: userMsg.text,
                createdAt: serverTimestamp()
              });
            } catch (e) {
              console.error("Error saving video:", e);
            }

            setMessages(prev => prev.map(m => m.id === loadingId ? { 
              id: loadingId, 
              role: 'model', 
              videoUrl: permanentVideoUrl || videoUrl, 
              text: t('ai.video_success') || "Sequence rendered successfully." 
            } : m));
            
            // Track generation in Firestore
            if (user) {
              const userRef = doc(db, 'users', user.uid);
              await updateDoc(userRef, {
                videosGenerated: increment(1)
              });
            }
          } else {
            throw new Error("No video URL returned from model.");
          }
        }
      } catch (error: any) {
        console.error("AI Error:", error);
        setMessages(prev => prev.map(m => m.role === 'model' && m.isLoading ? { 
          ...m, 
          isLoading: false, 
          text: `Error: ${error.message || "The neural link was interrupted. Please attempt the generation again."}` 
        } : m));
      } finally {
        setIsGenerating(false);
      }
  };

  const cameraMovements = [
    { name: 'Static', img: 'https://picsum.photos/seed/static/200' },
    { name: 'Handheld', img: 'https://picsum.photos/seed/handheld/200' },
    { name: 'Zoom Out', img: 'https://picsum.photos/seed/zoomout/200' },
    { name: 'Zoom In', img: 'https://picsum.photos/seed/zoomin/200' },
    { name: 'Camera follows', img: 'https://picsum.photos/seed/follow/200' },
    { name: 'Pan left', img: 'https://picsum.photos/seed/panleft/200' },
    { name: 'Pan right', img: 'https://picsum.photos/seed/panright/200' },
    { name: 'Tilt up', img: 'https://picsum.photos/seed/tiltup/200' },
    { name: 'Tilt down', img: 'https://picsum.photos/seed/tiltdown/200' },
    { name: 'Orbit around', img: 'https://picsum.photos/seed/orbit/200' },
    { name: 'Dolly in', img: 'https://picsum.photos/seed/dollyin/200' },
    { name: 'Dolly out', img: 'https://picsum.photos/seed/dollyout/200' },
    { name: 'Jib up', img: 'https://picsum.photos/seed/jibup/200' },
    { name: 'Jib down', img: 'https://picsum.photos/seed/jibdown/200' },
    { name: 'Drone shot', img: 'https://picsum.photos/seed/drone/200' },
    { name: 'Dolly left', img: 'https://picsum.photos/seed/dollyleft/200' },
    { name: 'Dolly right', img: 'https://picsum.photos/seed/dollyright/200' },
    { name: '360 roll', img: 'https://picsum.photos/seed/roll/200' }
  ];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-[#151515] border border-white/10 rounded-[2.5rem] p-12 text-center max-w-md shadow-2xl"
        >
          <div className="w-20 h-20 bg-gold-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-gold-500/20">
            <LogIn className="w-10 h-10 text-gold-500" />
          </div>
          <h2 className="text-3xl font-display font-bold mb-4">{t('ai.sign_in_required')}</h2>
          <p className="text-gray-400 mb-10 leading-relaxed">{t('ai.sign_in_to_generate')}</p>
          <button 
            onClick={handleLogin} 
            className="w-full py-5 bg-gold-500 hover:bg-gold-400 text-black font-bold rounded-2xl transition-all duration-300 shadow-[0_0_30px_rgba(253,197,0,0.2)]"
          >
            {t('nav.login') || 'Sign In with Google'}
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white pt-24 pb-32 relative overflow-hidden flex flex-col font-sans">
      {/* Background Glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gold-500/5 blur-[120px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex-1 flex flex-col w-full">
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col items-center justify-center mb-12">
          <AnimatePresence mode="wait">
            {messages.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center space-y-6"
              >
                <div className="text-gray-500 font-bold uppercase tracking-[0.3em] text-[10px]">Cinema Studio 2.0</div>
                <h1 className="text-4xl md:text-6xl font-display font-bold max-w-2xl mx-auto leading-tight">
                  What would you shoot with <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-purple-400 to-gold-400">infinite budget?</span>
                </h1>
              </motion.div>
            ) : (
              <div className="w-full max-w-4xl space-y-8 overflow-y-auto max-h-[60vh] scrollbar-hide px-4">
                {messages.map((msg) => (
                  <motion.div 
                    key={msg.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[80%] space-y-4 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                      {msg.text && (
                        <div className={`inline-block p-4 rounded-2xl ${msg.role === 'user' ? 'bg-gold-500 text-black font-medium' : 'bg-white/5 border border-white/10 text-gray-300'}`}>
                          {msg.text}
                        </div>
                      )}
                      {msg.isLoading && (
                        <div className="flex items-center gap-2 text-gold-500 font-mono text-xs uppercase tracking-widest">
                          <Loader2 size={14} className="animate-spin" />
                          {msg.loadingText}
                        </div>
                      )}
                      {msg.imageUrl && (
                        <img src={msg.imageUrl} alt="Generated" className="rounded-2xl border border-white/10 w-full max-w-md shadow-2xl" />
                      )}
                      {msg.videoUrl && (
                        <video src={msg.videoUrl} controls className="rounded-2xl border border-white/10 w-full max-w-2xl shadow-2xl" />
                      )}
                    </div>
                  </motion.div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Controls */}
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-5xl px-4 space-y-4">
          {/* Director Panel */}
          <AnimatePresence>
            {showDirectorPanel && mode === 'video' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="bg-[#151515]/80 backdrop-blur-2xl border border-white/10 rounded-3xl p-4 shadow-2xl"
              >
                <div className="flex items-center justify-between mb-4 px-2">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-500">
                    <Monitor size={12} />
                    {t('ai.director_panel')}
                  </div>
                  <button onClick={() => setShowDirectorPanel(false)} className="text-gray-500 hover:text-white">
                    <ChevronDown size={14} />
                  </button>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <div className="text-[9px] text-gray-500 uppercase font-bold">{t('ai.movement')}</div>
                    <button 
                      onClick={() => setShowCameraMovement(!showCameraMovement)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-2 flex items-center justify-between text-xs hover:bg-white/10 transition-all"
                    >
                      {movement}
                      <ChevronDown size={12} />
                    </button>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[9px] text-gray-500 uppercase font-bold">{t('ai.duration')} ({duration}s)</div>
                    <div className="px-2 py-2">
                      <input 
                        type="range" 
                        min="5" 
                        max="10" 
                        value={duration} 
                        onChange={(e) => setDuration(parseInt(e.target.value))}
                        className="w-full accent-gold-500"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[9px] text-gray-500 uppercase font-bold">{t('ai.start_frame')}</div>
                    <label className="w-full bg-white/5 border border-white/10 rounded-xl p-2 flex items-center justify-center text-xs hover:bg-white/10 transition-all cursor-pointer relative overflow-hidden">
                      {startFrame ? (
                        <img src={startFrame} alt="Start" className="absolute inset-0 w-full h-full object-cover opacity-50" />
                      ) : (
                        <Upload size={12} />
                      )}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'start')} />
                    </label>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[9px] text-gray-500 uppercase font-bold">{t('ai.end_frame')}</div>
                    <label className="w-full bg-white/5 border border-white/10 rounded-xl p-2 flex items-center justify-center text-xs hover:bg-white/10 transition-all cursor-pointer relative overflow-hidden">
                      {endFrame ? (
                        <img src={endFrame} alt="End" className="absolute inset-0 w-full h-full object-cover opacity-50" />
                      ) : (
                        <Upload size={12} />
                      )}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'end')} />
                    </label>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[9px] text-gray-500 uppercase font-bold">AI Studio Tools</div>
                    <button 
                      onClick={() => setUseSearch(!useSearch)}
                      className={`w-full border rounded-xl p-2 flex items-center justify-center gap-2 text-[10px] font-bold transition-all ${
                        useSearch ? 'bg-gold-500/20 border-gold-500 text-gold-500' : 'bg-white/5 border-white/10 text-gray-500 hover:bg-white/10'
                      }`}
                    >
                      <Sparkles size={12} />
                      {useSearch ? 'Search Grounding ON' : 'Search Grounding OFF'}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Camera Movement Selector */}
          <AnimatePresence>
            {showCameraMovement && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute bottom-full left-0 w-full mb-4 bg-[#151515]/95 backdrop-blur-3xl border border-white/10 rounded-3xl p-6 shadow-2xl max-h-[400px] overflow-y-auto"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="bg-white text-black px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                    {t('ai.camera_movement')}
                  </div>
                  <button onClick={() => setShowCameraMovement(false)} className="text-gray-500 hover:text-white">
                    <X size={20} />
                  </button>
                </div>
                <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                  {cameraMovements.map((move) => (
                    <button
                      key={move.name}
                      onClick={() => {
                        setMovement(move.name);
                        setShowCameraMovement(false);
                      }}
                      className="group space-y-2 text-center"
                    >
                      <div className="aspect-square bg-white/5 rounded-2xl border border-white/10 group-hover:border-white/30 transition-all overflow-hidden relative">
                        <img src={move.img} alt={move.name} className="w-full h-full object-cover opacity-50 group-hover:opacity-100 transition-opacity" />
                        {movement === move.name && <div className="absolute inset-0 border-2 border-white rounded-2xl" />}
                      </div>
                      <div className="text-[10px] font-bold text-gray-400 group-hover:text-white transition-colors">{move.name}</div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Toolbar */}
          <div className="bg-[#151515]/80 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-2 flex items-center gap-4 shadow-2xl">
            {/* Mode Switcher */}
            <div className="flex flex-col gap-1 px-2 border-r border-white/5">
              <button 
                onClick={() => setMode('image')}
                className={`p-2 rounded-xl transition-all ${mode === 'image' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <ImageIcon size={18} />
              </button>
              <button 
                onClick={() => setMode('video')}
                className={`p-2 rounded-xl transition-all ${mode === 'video' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <Video size={18} />
              </button>
            </div>

            {/* Prompt Input */}
            <div className="flex-1 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <button className="p-1.5 bg-white/5 rounded-lg text-gray-500 hover:text-white transition-all">
                  <Plus size={16} />
                </button>
                <input 
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={mode === 'image' ? t('ai.prompt_placeholder_image') : t('ai.prompt_placeholder_video')}
                  className="flex-1 bg-transparent border-none focus:outline-none text-sm placeholder:text-gray-600"
                />
              </div>
              <div className="flex items-center gap-2">
                <button className="px-2 py-1 bg-white/5 rounded-lg text-[9px] font-bold text-gray-500 hover:text-white transition-all flex items-center gap-1">
                  1/4 <Plus size={8} />
                </button>
                <button 
                  onClick={() => setAspectRatio(aspectRatio === '16:9' ? '9:16' : '16:9')}
                  className="px-2 py-1 bg-white/5 rounded-lg text-[9px] font-bold text-gray-500 hover:text-white transition-all flex items-center gap-1"
                >
                  <Monitor size={10} /> {aspectRatio}
                </button>
                <button 
                  onClick={() => setResolution(resolution === '1080p' ? '720p' : '1080p')}
                  className="px-2 py-1 bg-white/5 rounded-lg text-[9px] font-bold text-gray-500 hover:text-white transition-all flex items-center gap-1"
                >
                  <Zap size={10} /> {resolution}
                </button>
                <button className="px-2 py-1 bg-white/5 rounded-lg text-[9px] font-bold text-gray-500 hover:text-white transition-all flex items-center gap-1">
                  <Layers size={10} /> 1x1
                </button>
                <button className="px-2 py-1 bg-white/5 rounded-lg text-[9px] font-bold text-gray-500 hover:text-white transition-all">
                  @
                </button>
              </div>
            </div>

            {/* Generate Button */}
            <button 
              onClick={handleSend}
              disabled={isGenerating || !input.trim()}
              className="bg-[#e2ff46] hover:bg-[#d4f03c] text-black px-6 py-4 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all shadow-[0_0_30px_rgba(226,255,70,0.2)] disabled:opacity-50 disabled:grayscale"
            >
              {isGenerating ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  {t('ai.generate').toUpperCase()}
                  <Sparkles size={14} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {!hasKey && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#151515] border border-white/10 rounded-[2.5rem] p-12 text-center max-w-md shadow-2xl"
          >
            <div className="w-20 h-20 bg-gold-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-gold-500/20">
              <Key className="w-10 h-10 text-gold-500" />
            </div>
            <h2 className="text-3xl font-display font-bold mb-4">{t('ai.neural_link_required')}</h2>
            <p className="text-gray-400 mb-10 leading-relaxed">{t('ai.auth_credentials')}</p>
            <button 
              onClick={handleSelectKey} 
              className="w-full py-5 bg-gold-500 hover:bg-gold-400 text-black font-bold rounded-2xl transition-all duration-300 shadow-[0_0_30px_rgba(253,197,0,0.2)]"
            >
              {t('ai.connect_key')}
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
