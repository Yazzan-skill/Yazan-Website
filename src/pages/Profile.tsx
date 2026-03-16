import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { User, Camera, Save, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../contexts/TranslationContext';
import { db, storage } from '../firebase';
import { doc, updateDoc, collection, query, where, getDocs, orderBy, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Trash2, Download, ExternalLink, Grid, List } from 'lucide-react';

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const { t } = useTranslation();
  const [name, setName] = useState(profile?.name || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [generations, setGenerations] = useState<any[]>([]);
  const [loadingGens, setLoadingGens] = useState(true);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setPhotoURL(profile.photoURL);
    }
  }, [profile]);

  useEffect(() => {
    const fetchGenerations = async () => {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'user_generations'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const querySnapshot = await getDocs(q);
        const gens = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setGenerations(gens);
      } catch (error) {
        console.error("Error fetching generations:", error);
      }
      setLoadingGens(false);
    };

    fetchGenerations();
  }, [user]);

  const handleDeleteGen = async (id: string) => {
    if (!window.confirm('Delete this generation?')) return;
    try {
      await deleteDoc(doc(db, 'user_generations', id));
      setGenerations(prev => prev.filter(g => g.id !== id));
      showStatus('success', 'Generation deleted.');
    } catch (error) {
      console.error("Delete error:", error);
      showStatus('error', 'Failed to delete.');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    try {
      const storageRef = ref(storage, `profiles/${user.uid}_${Date.now()}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setPhotoURL(url);
      showStatus('success', 'Photo uploaded!');
    } catch (error) {
      console.error("Upload error:", error);
      showStatus('error', 'Failed to upload photo.');
    }
    setUploading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        name,
        photoURL
      });
      await refreshProfile();
      showStatus('success', t('profile.success'));
    } catch (error) {
      console.error("Save error:", error);
      showStatus('error', 'Failed to save profile.');
    }
    setSaving(false);
  };

  const showStatus = (type: 'success' | 'error', message: string) => {
    setStatus({ type, message });
    setTimeout(() => setStatus(null), 3000);
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-forest-950 pt-32 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-forest-900 rounded-[2.5rem] border border-white/10 p-8 md:p-12 shadow-2xl"
        >
          <div className="text-center mb-12">
            <h1 className="text-4xl font-display font-bold text-white mb-2">{t('profile.title')}</h1>
            <p className="text-gray-400">{t('profile.subtitle')}</p>
          </div>

          {status && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mb-8 p-4 rounded-2xl flex items-center gap-3 ${
                status.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}
            >
              {status.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
              {status.message}
            </motion.div>
          )}

          <form onSubmit={handleSave} className="space-y-8">
            {/* Photo Section */}
            <div className="flex flex-col items-center gap-6">
              <div className="relative group">
                <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-gold-500/20 group-hover:border-gold-500 transition-all">
                  {photoURL ? (
                    <img src={photoURL} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-forest-800 flex items-center justify-center">
                      <User size={48} className="text-gray-500" />
                    </div>
                  )}
                </div>
                <label className="absolute bottom-0 right-0 p-2 bg-gold-500 rounded-full text-forest-950 cursor-pointer hover:scale-110 transition-all shadow-lg">
                  {uploading ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} disabled={uploading} />
                </label>
              </div>
              <p className="text-xs text-gray-500 uppercase tracking-widest font-bold">{t('profile.photo')}</p>
            </div>

            {/* Form Fields */}
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm text-gray-400 ml-1">{t('profile.name')}</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-forest-950 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-gold-500 outline-none transition-all"
                  placeholder="Your display name"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-400 ml-1">Email</label>
                <input
                  type="email"
                  value={user.email || ''}
                  disabled
                  className="w-full bg-forest-950/50 border border-white/5 rounded-2xl px-6 py-4 text-gray-500 cursor-not-allowed"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || uploading}
              className="w-full bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold py-5 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" /> : <Save size={20} />}
              {t('profile.save')}
            </button>
          </form>
        </motion.div>

        {/* Generations Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-12 space-y-8"
        >
          <div className="flex items-center justify-between px-4">
            <h2 className="text-2xl font-display font-bold text-white flex items-center gap-3">
              <Grid className="text-gold-500" /> My Generations
            </h2>
            <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">
              {generations.length} items
            </div>
          </div>

          {loadingGens ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="animate-spin text-gold-500" size={32} />
            </div>
          ) : generations.length === 0 ? (
            <div className="bg-forest-900/50 rounded-[2.5rem] border border-white/5 p-12 text-center">
              <p className="text-gray-500">No generations found. Start creating in the AI Assistant!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {generations.map((gen) => (
                <motion.div
                  key={gen.id}
                  layout
                  className="bg-forest-900 rounded-3xl border border-white/10 overflow-hidden group shadow-xl"
                >
                  <div className="aspect-video relative overflow-hidden bg-black">
                    {gen.type === 'image' ? (
                      <img src={gen.url} alt={gen.prompt} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <video src={gen.url} className="w-full h-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-6">
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => window.open(gen.url, '_blank')}
                          className="p-3 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20 transition-all"
                        >
                          <ExternalLink size={18} />
                        </button>
                        <button 
                          onClick={() => handleDeleteGen(gen.id)}
                          className="p-3 bg-red-500/20 backdrop-blur-md rounded-full text-red-400 hover:bg-red-500/40 transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                    {gen.type === 'video' && (
                      <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-md px-2 py-1 rounded-md text-[10px] font-bold text-white uppercase tracking-widest">
                        Video
                      </div>
                    )}
                  </div>
                  <div className="p-6 space-y-2">
                    <p className="text-gray-300 text-sm line-clamp-2 italic">"{gen.prompt}"</p>
                    <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">
                      {gen.createdAt?.toDate ? gen.createdAt.toDate().toLocaleDateString() : 'Recently'}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
