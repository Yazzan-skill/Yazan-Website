import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, X, Send, Paperclip, Loader2, User, Bot, FileText, Download } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db, storage } from '../firebase';
import { collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, setDoc, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export default function SupportChat() {
  const { user, profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || !isOpen) return;

    const initChat = async () => {
      const chatRef = doc(db, 'support_chats', user.uid);
      const chatSnap = await getDoc(chatRef);
      
      if (!chatSnap.exists()) {
        await setDoc(chatRef, {
          userId: user.uid,
          userName: profile?.name || user.displayName || 'Anonymous',
          userEmail: user.email,
          lastMessage: 'Chat started',
          lastUpdatedAt: serverTimestamp(),
          status: 'open'
        });
      }
      setChatId(user.uid);
    };

    initChat();
  }, [user, isOpen, profile]);

  useEffect(() => {
    if (!chatId || !isOpen) return;

    const q = query(
      collection(db, 'support_messages'),
      where('chatId', '==', chatId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
      setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });

    return () => unsubscribe();
  }, [chatId, isOpen]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!message.trim() || !chatId || !user) return;

    const text = message.trim();
    setMessage('');

    try {
      await addDoc(collection(db, 'support_messages'), {
        chatId,
        senderId: user.uid,
        text,
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'support_chats', chatId), {
        lastMessage: text,
        lastUpdatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Send error:", error);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !chatId || !user) return;

    setUploading(true);
    try {
      const storageRef = ref(storage, `support/${chatId}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);

      await addDoc(collection(db, 'support_messages'), {
        chatId,
        senderId: user.uid,
        fileUrl: url,
        fileName: file.name,
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'support_chats', chatId), {
        lastMessage: `📎 File: ${file.name}`,
        lastUpdatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Upload error:", error);
    }
    setUploading(false);
  };

  if (!user) return null;

  return (
    <div className="fixed bottom-8 right-8 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="absolute bottom-20 right-0 w-[350px] sm:w-[400px] h-[500px] bg-forest-900 border border-white/10 rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-forest-800 p-6 flex items-center justify-between border-bottom border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gold-500 rounded-full flex items-center justify-center text-forest-950">
                  <Bot size={20} />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">Support Assistant</h3>
                  <p className="text-gold-500 text-[10px] uppercase tracking-widest font-bold">Online</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
              {messages.length === 0 && (
                <div className="text-center py-12 space-y-4">
                  <div className="w-16 h-16 bg-forest-800 rounded-full flex items-center justify-center mx-auto text-gray-500">
                    <MessageCircle size={32} />
                  </div>
                  <p className="text-gray-500 text-sm">How can we help you today?</p>
                </div>
              )}
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.senderId === user.uid ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-4 rounded-2xl text-sm ${
                    msg.senderId === user.uid 
                      ? 'bg-gold-500 text-forest-950 font-medium' 
                      : 'bg-forest-800 text-white'
                  }`}>
                    {msg.text && <p>{msg.text}</p>}
                    {msg.fileUrl && (
                      <a 
                        href={msg.fileUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 mt-1 p-2 bg-black/10 rounded-lg hover:bg-black/20 transition-all"
                      >
                        <FileText size={16} />
                        <span className="truncate max-w-[150px]">{msg.fileName}</span>
                        <Download size={14} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
              <div ref={scrollRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="p-4 bg-forest-800 border-t border-white/5">
              <div className="flex items-center gap-2">
                <label className="p-2 text-gray-400 hover:text-gold-500 cursor-pointer transition-all">
                  {uploading ? <Loader2 className="animate-spin" size={20} /> : <Paperclip size={20} />}
                  <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                </label>
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="flex-1 bg-forest-950 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:border-gold-500 outline-none transition-all"
                />
                <button 
                  type="submit"
                  disabled={!message.trim()}
                  className="p-2 bg-gold-500 text-forest-950 rounded-xl hover:bg-gold-400 transition-all disabled:opacity-50"
                >
                  <Send size={20} />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-16 h-16 bg-gold-500 rounded-full flex items-center justify-center text-forest-950 shadow-2xl relative"
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
        {!isOpen && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-forest-950" />
        )}
      </motion.button>
    </div>
  );
}
