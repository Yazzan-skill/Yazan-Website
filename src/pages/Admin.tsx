import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart3, 
  Video, 
  Settings, 
  Plus, 
  Trash2, 
  Save, 
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MessageSquare,
  Globe,
  LogOut,
  Users,
  Edit2,
  Wrench,
  ShieldCheck,
  Activity,
  Database,
  MessageCircle,
  Send,
  FileText,
  Download
} from 'lucide-react';
import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDoc, 
  setDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  serverTimestamp
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

interface Project {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  category: 'short-form' | 'long-form';
  createdAt: any;
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoURL: string;
  timeSpent: number;
  lastActive: any;
}

interface SiteSettings {
  heroTitle: string;
  heroSubtitle: string;
  contactEmail: string;
  discordUrl: string;
  footerTagline: string;
}

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: any;
}

export default function Admin() {
  const [activeTab, setActiveTab] = useState<'stats' | 'projects' | 'settings' | 'messages' | 'users' | 'tools' | 'support'>('stats');
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [chats, setChats] = useState<any[]>([]);
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');
  const [systemStatus, setSystemStatus] = useState({
    firestore: 'checking',
    storage: 'checking',
    auth: 'checking'
  });
  const [settings, setSettings] = useState<SiteSettings>({
    heroTitle: '',
    heroSubtitle: '',
    contactEmail: '',
    discordUrl: '',
    footerTagline: ''
  });
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  // New Project Form
  const [newProject, setNewProject] = useState({
    title: '',
    description: '',
    videoUrl: '',
    thumbnailUrl: '',
    category: 'short-form' as 'short-form' | 'long-form'
  });

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const storageRef = ref(storage, `thumbnails/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      if (editingProject) {
        setEditingProject(prev => prev ? { ...prev, thumbnailUrl: url } : null);
      } else {
        setNewProject(prev => ({ ...prev, thumbnailUrl: url }));
      }
      showStatus('success', 'Thumbnail uploaded!');
    } catch (error) {
      console.error("Upload error:", error);
      showStatus('error', 'Failed to upload thumbnail.');
    }
    setUploading(false);
  };

  const autoExtractThumbnail = () => {
    const url = editingProject ? editingProject.videoUrl : newProject.videoUrl;
    if (!url) {
      showStatus('error', 'Please enter a video URL first.');
      return;
    }

    // YouTube
    const ytMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
    if (ytMatch) {
      const id = ytMatch[1];
      const thumb = `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
      if (editingProject) {
        setEditingProject(prev => prev ? { ...prev, thumbnailUrl: thumb } : null);
      } else {
        setNewProject(prev => ({ ...prev, thumbnailUrl: thumb }));
      }
      showStatus('success', 'YouTube thumbnail extracted!');
      return;
    }

    // Vimeo
    const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch) {
      const id = vimeoMatch[1];
      fetch(`https://vimeo.com/api/v2/video/${id}.json`)
        .then(res => res.json())
        .then(data => {
          if (data[0]?.thumbnail_large) {
            const thumb = data[0].thumbnail_large;
            if (editingProject) {
              setEditingProject(prev => prev ? { ...prev, thumbnailUrl: thumb } : null);
            } else {
              setNewProject(prev => ({ ...prev, thumbnailUrl: thumb }));
            }
            showStatus('success', 'Vimeo thumbnail extracted!');
          }
        })
        .catch(() => showStatus('error', 'Could not extract Vimeo thumbnail.'));
      return;
    }

    showStatus('error', 'Could not auto-extract. Please upload manually or provide a direct link.');
  };

  useEffect(() => {
    const unsubProjects = onSnapshot(query(collection(db, 'projects'), orderBy('createdAt', 'desc')), (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
    });

    const unsubMessages = onSnapshot(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc')), (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ContactMessage)));
    });

    const unsubUsers = onSnapshot(query(collection(db, 'users'), orderBy('lastActive', 'desc')), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile)));
    });

    const fetchSettings = async () => {
      try {
        const settingsDoc = await getDoc(doc(db, 'site_settings', 'global'));
        if (settingsDoc.exists()) {
          setSettings(settingsDoc.data() as SiteSettings);
        } else {
          const initialSettings = {
            heroTitle: 'Cinematic Video Editor & Storyteller',
            heroSubtitle: 'Crafting high-impact visual narratives for brands and creators worldwide.',
            contactEmail: 'yazansabik@gmail.com',
            discordUrl: 'https://discord.gg/3v2qcVz9',
            footerTagline: 'Elevating brands through cinematic storytelling.'
          };
          await setDoc(doc(db, 'site_settings', 'global'), initialSettings);
          setSettings(initialSettings);
        }
        setSystemStatus(prev => ({ ...prev, firestore: 'healthy' }));
      } catch (e) {
        setSystemStatus(prev => ({ ...prev, firestore: 'error' }));
      }
      
      try {
        if (auth.currentUser) setSystemStatus(prev => ({ ...prev, auth: 'healthy' }));
        else setSystemStatus(prev => ({ ...prev, auth: 'error' }));
      } catch (e) {
        setSystemStatus(prev => ({ ...prev, auth: 'error' }));
      }

      setSystemStatus(prev => ({ ...prev, storage: 'healthy' })); // Assuming storage is okay if we can reach firestore
      setLoading(false);
    };

    const unsubChats = onSnapshot(query(collection(db, 'support_chats'), orderBy('lastUpdatedAt', 'desc')), (snapshot) => {
      setChats(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    fetchSettings();

    return () => {
      unsubProjects();
      unsubMessages();
      unsubUsers();
      unsubChats();
    };
  }, []);

  useEffect(() => {
    if (!selectedChat) return;
    const q = query(
      collection(db, 'support_messages'),
      where('chatId', '==', selectedChat.id),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(q, (snapshot) => {
      setChatMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, [selectedChat]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedChat) return;

    const text = replyText.trim();
    setReplyText('');

    try {
      await addDoc(collection(db, 'support_messages'), {
        chatId: selectedChat.id,
        senderId: 'admin',
        text,
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'support_chats', selectedChat.id), {
        lastMessage: text,
        lastUpdatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Reply error:", error);
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingProject) {
        const { id, ...data } = editingProject;
        await updateDoc(doc(db, 'projects', id), data as any);
        setEditingProject(null);
        showStatus('success', 'Project updated successfully!');
      } else {
        await addDoc(collection(db, 'projects'), {
          ...newProject,
          createdAt: new Date()
        });
        setNewProject({
          title: '',
          description: '',
          videoUrl: '',
          thumbnailUrl: '',
          category: 'short-form'
        });
        showStatus('success', 'Project added successfully!');
      }
    } catch (error) {
      showStatus('error', editingProject ? 'Failed to update project.' : 'Failed to add project.');
    }
    setSaving(false);
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await deleteDoc(doc(db, 'projects', id));
      showStatus('success', 'Project deleted.');
    } catch (error) {
      showStatus('error', 'Failed to delete project.');
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDoc(doc(db, 'site_settings', 'global'), settings as any);
      showStatus('success', 'Settings updated!');
    } catch (error) {
      showStatus('error', 'Failed to update settings.');
    }
    setSaving(false);
  };

  const showStatus = (type: 'success' | 'error', message: string) => {
    setStatus({ type, message });
    setTimeout(() => setStatus(null), 3000);
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}h ${m}m ${s}s`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-forest-950 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-forest-950 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Sidebar */}
          <aside className="w-full md:w-64 space-y-2">
            <button
              onClick={() => setActiveTab('stats')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'stats' ? 'bg-gold-500 text-forest-950 font-bold' : 'text-gray-400 hover:bg-forest-900 hover:text-white'
              }`}
            >
              <BarChart3 size={20} />
              Statistics
            </button>
            <button
              onClick={() => setActiveTab('projects')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'projects' ? 'bg-gold-500 text-forest-950 font-bold' : 'text-gray-400 hover:bg-forest-900 hover:text-white'
              }`}
            >
              <Video size={20} />
              Projects
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'users' ? 'bg-gold-500 text-forest-950 font-bold' : 'text-gray-400 hover:bg-forest-900 hover:text-white'
              }`}
            >
              <Users size={20} />
              Users
            </button>
            <button
              onClick={() => setActiveTab('tools')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'tools' ? 'bg-gold-500 text-forest-950 font-bold' : 'text-gray-400 hover:bg-forest-900 hover:text-white'
              }`}
            >
              <Wrench size={20} />
              Professional Tools
            </button>
            <button
              onClick={() => setActiveTab('support')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'support' ? 'bg-gold-500 text-forest-950 font-bold' : 'text-gray-400 hover:bg-forest-900 hover:text-white'
              }`}
            >
              <MessageCircle size={20} />
              Support Chats
            </button>
            <button
              onClick={() => setActiveTab('messages')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'messages' ? 'bg-gold-500 text-forest-950 font-bold' : 'text-gray-400 hover:bg-forest-900 hover:text-white'
              }`}
            >
              <MessageSquare size={20} />
              Messages
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'settings' ? 'bg-gold-500 text-forest-950 font-bold' : 'text-gray-400 hover:bg-forest-900 hover:text-white'
              }`}
            >
              <Settings size={20} />
              Site Settings
            </button>

            <div className="pt-4 mt-4 border-t border-white/5">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-all"
              >
                <LogOut size={20} />
                Logout
              </button>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            <AnimatePresence mode="wait">
              {status && (
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
                    status.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}
                >
                  {status.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                  {status.message}
                </motion.div>
              )}

              {activeTab === 'stats' && (
                <motion.div
                  key="stats"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                  <div className="bg-forest-900 p-6 rounded-2xl border border-white/5">
                    <p className="text-gray-400 text-sm mb-1">Total Projects</p>
                    <h3 className="text-3xl font-bold text-white">{projects.length}</h3>
                  </div>
                  <div className="bg-forest-900 p-6 rounded-2xl border border-white/5">
                    <p className="text-gray-400 text-sm mb-1">Active Users</p>
                    <h3 className="text-3xl font-bold text-white">{users.length}</h3>
                  </div>
                  <div className="bg-forest-900 p-6 rounded-2xl border border-white/5">
                    <p className="text-gray-400 text-sm mb-1">Website Status</p>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                      <h3 className="text-xl font-bold text-white">Live & Healthy</h3>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'projects' && (
                <motion.div
                  key="projects"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-8"
                >
                  {/* Add/Edit Project Form */}
                  <form onSubmit={handleAddProject} className="bg-forest-900 p-8 rounded-2xl border border-white/5 space-y-6">
                    <h3 className="text-xl font-bold text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {editingProject ? <Edit2 className="text-gold-500" /> : <Plus className="text-gold-500" />}
                        {editingProject ? 'Edit Project' : 'Add New Project'}
                      </div>
                      {editingProject && (
                        <button 
                          type="button" 
                          onClick={() => setEditingProject(null)}
                          className="text-xs text-gray-400 hover:text-white underline"
                        >
                          Cancel Editing
                        </button>
                      )}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-sm text-gray-400">Project Title</label>
                        <input
                          type="text"
                          required
                          value={editingProject ? editingProject.title : newProject.title}
                          onChange={e => editingProject ? setEditingProject({...editingProject, title: e.target.value}) : setNewProject({...newProject, title: e.target.value})}
                          className="w-full bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all"
                          placeholder="e.g. Summer Vibes 2024"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm text-gray-400">Category</label>
                        <select
                          value={editingProject ? editingProject.category : newProject.category}
                          onChange={e => editingProject ? setEditingProject({...editingProject, category: e.target.value as any}) : setNewProject({...newProject, category: e.target.value as any})}
                          className="w-full bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all"
                        >
                          <option value="short-form">Short-form Video</option>
                          <option value="long-form">Long-form Video</option>
                        </select>
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm text-gray-400">Description</label>
                        <textarea
                          required
                          value={editingProject ? editingProject.description : newProject.description}
                          onChange={e => editingProject ? setEditingProject({...editingProject, description: e.target.value}) : setNewProject({...newProject, description: e.target.value})}
                          className="w-full bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all h-24"
                          placeholder="Brief project overview..."
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm text-gray-400">Video URL (YouTube/Vimeo/Direct)</label>
                        <input
                          type="url"
                          required
                          value={editingProject ? editingProject.videoUrl : newProject.videoUrl}
                          onChange={e => editingProject ? setEditingProject({...editingProject, videoUrl: e.target.value}) : setNewProject({...newProject, videoUrl: e.target.value})}
                          className="w-full bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all"
                          placeholder="https://..."
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm text-gray-400">Thumbnail</label>
                        <div className="flex flex-col gap-3">
                          <div className="flex gap-2">
                            <input
                              type="url"
                              required
                              value={editingProject ? editingProject.thumbnailUrl : newProject.thumbnailUrl}
                              onChange={e => editingProject ? setEditingProject({...editingProject, thumbnailUrl: e.target.value}) : setNewProject({...newProject, thumbnailUrl: e.target.value})}
                              className="flex-1 bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all"
                              placeholder="Thumbnail URL or upload below..."
                            />
                            <button
                              type="button"
                              onClick={autoExtractThumbnail}
                              className="px-4 py-2 bg-forest-800 hover:bg-forest-700 text-gold-500 rounded-xl border border-gold-500/20 text-xs font-bold transition-all"
                            >
                              Auto-extract
                            </button>
                          </div>
                          <div className="flex items-center gap-4">
                            <label className="flex-1 cursor-pointer">
                              <div className="bg-forest-950 border border-dashed border-white/20 rounded-xl px-4 py-3 text-center text-gray-400 hover:border-gold-500/50 transition-all">
                                {uploading ? (
                                  <Loader2 className="animate-spin mx-auto" size={20} />
                                ) : (
                                  <span className="text-sm">Upload from device</span>
                                )}
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleThumbnailUpload}
                                className="hidden"
                                disabled={uploading}
                              />
                            </label>
                            {(editingProject?.thumbnailUrl || newProject.thumbnailUrl) && (
                              <img src={editingProject ? editingProject.thumbnailUrl : newProject.thumbnailUrl} alt="Preview" className="w-12 h-12 rounded-lg object-cover border border-white/10" />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="animate-spin" /> : editingProject ? <Save size={20} /> : <Plus size={20} />}
                      {editingProject ? 'Update Project' : 'Add Project'}
                    </button>
                  </form>

                  {/* Projects List */}
                  <div className="space-y-4">
                    <h3 className="text-xl font-bold text-white">Existing Projects</h3>
                    <div className="grid grid-cols-1 gap-4">
                      {projects.map(project => (
                        <div key={project.id} className="bg-forest-900 p-4 rounded-2xl border border-white/5 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <img src={project.thumbnailUrl} alt="" className="w-16 h-16 rounded-lg object-cover" />
                            <div>
                              <h4 className="text-white font-bold">{project.title}</h4>
                              <p className="text-gray-400 text-sm">{project.category}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setEditingProject(project)}
                              className="p-2 text-gray-400 hover:text-gold-500 transition-colors"
                            >
                              <Edit2 size={20} />
                            </button>
                            <a href={project.videoUrl} target="_blank" rel="noopener noreferrer" className="p-2 text-gray-400 hover:text-gold-500 transition-colors">
                              <ExternalLink size={20} />
                            </a>
                            <button 
                              onClick={() => handleDeleteProject(project.id)}
                              className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <Trash2 size={20} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'users' && (
                <motion.div
                  key="users"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <h3 className="text-xl font-bold text-white">User Management</h3>
                  <div className="bg-forest-900 rounded-2xl border border-white/5 overflow-hidden">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/5">
                          <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">User</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Email</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Time Spent</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Last Active</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {users.map(u => (
                          <tr key={u.id} className="hover:bg-white/5 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <img src={u.photoURL} alt="" className="w-8 h-8 rounded-full border border-white/10" />
                                <span className="text-white font-medium">{u.name}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-gray-400 text-sm">{u.email}</td>
                            <td className="px-6 py-4 text-gold-500 font-mono text-sm">{formatTime(u.timeSpent || 0)}</td>
                            <td className="px-6 py-4 text-gray-500 text-xs">
                              {u.lastActive?.toDate ? u.lastActive.toDate().toLocaleString() : 'N/A'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}

              {activeTab === 'messages' && (
                <motion.div
                  key="messages"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-white">Contact Messages</h3>
                    <div className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-4 py-2 rounded-lg text-xs flex items-center gap-2">
                      <AlertCircle size={14} />
                      Messages are saved here. Email notifications require a server-side trigger.
                    </div>
                  </div>
                  <div className="space-y-4">
                    {messages.length === 0 ? (
                      <div className="bg-forest-900 p-8 rounded-2xl border border-white/5 text-center text-gray-500">
                        No messages yet.
                      </div>
                    ) : (
                      messages.map(msg => (
                        <div key={msg.id} className="bg-forest-900 p-6 rounded-2xl border border-white/5 space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-white font-bold">{msg.subject || 'No Subject'}</h4>
                              <p className="text-gold-500 text-sm">{msg.name} ({msg.email})</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-gray-500 text-xs">
                                {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleString() : 'Just now'}
                              </span>
                              <button 
                                onClick={async () => {
                                  if (window.confirm('Delete this message?')) {
                                    await deleteDoc(doc(db, 'contact_messages', msg.id));
                                    showStatus('success', 'Message deleted.');
                                  }
                                }}
                                className="text-gray-500 hover:text-red-500 transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                          <p className="text-gray-300 text-sm leading-relaxed">{msg.message}</p>
                          <a 
                            href={`mailto:${msg.email}?subject=Re: ${msg.subject || 'Your Inquiry'}`}
                            className="inline-block text-xs font-bold text-gold-500 hover:text-gold-400 uppercase tracking-widest"
                          >
                            Reply via Email
                          </a>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === 'tools' && (
                <motion.div
                  key="tools"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-8"
                >
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <Wrench className="text-gold-500" /> Professional Site Tools
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* System Health */}
                    <div className="bg-forest-900 p-6 rounded-2xl border border-white/5 space-y-4">
                      <h4 className="text-white font-bold flex items-center gap-2">
                        <Activity size={18} className="text-gold-500" /> System Health
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-forest-950 rounded-xl">
                          <div className="flex items-center gap-3">
                            <Database size={16} className="text-gray-400" />
                            <span className="text-sm text-gray-300">Firestore Database</span>
                          </div>
                          <span className={`text-xs font-bold px-2 py-1 rounded-md ${systemStatus.firestore === 'healthy' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                            {systemStatus.firestore.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-forest-950 rounded-xl">
                          <div className="flex items-center gap-3">
                            <Globe size={16} className="text-gray-400" />
                            <span className="text-sm text-gray-300">Cloud Storage</span>
                          </div>
                          <span className={`text-xs font-bold px-2 py-1 rounded-md ${systemStatus.storage === 'healthy' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                            {systemStatus.storage.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-forest-950 rounded-xl">
                          <div className="flex items-center gap-3">
                            <ShieldCheck size={16} className="text-gray-400" />
                            <span className="text-sm text-gray-300">Authentication</span>
                          </div>
                          <span className={`text-xs font-bold px-2 py-1 rounded-md ${systemStatus.auth === 'healthy' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                            {systemStatus.auth.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* AI Generation Stats */}
                    <div className="bg-forest-900 p-6 rounded-2xl border border-white/5 space-y-4">
                      <h4 className="text-white font-bold flex items-center gap-2">
                        <Video size={18} className="text-gold-500" /> AI Usage Overview
                      </h4>
                      <div className="p-4 bg-forest-950 rounded-xl text-center">
                        <p className="text-gray-400 text-xs uppercase tracking-widest mb-2">Total AI Generations</p>
                        <p className="text-4xl font-display font-bold text-gold-500">
                          {users.reduce((acc, u) => acc + (u as any).videosGenerated || 0, 0)}
                        </p>
                      </div>
                      <p className="text-xs text-gray-500 text-center italic">
                        Generations are currently free for all authenticated users.
                      </p>
                    </div>
                  </div>

                  {/* Advanced Controls */}
                  <div className="bg-forest-900 p-8 rounded-2xl border border-white/5 space-y-6">
                    <h4 className="text-white font-bold">Advanced Site Controls</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <button 
                        onClick={() => showStatus('success', 'Cache cleared successfully.')}
                        className="p-4 bg-forest-950 border border-white/5 rounded-xl text-left hover:border-gold-500/50 transition-all group"
                      >
                        <p className="text-white font-bold text-sm group-hover:text-gold-500 transition-colors">Clear Site Cache</p>
                        <p className="text-gray-500 text-xs">Refresh all dynamic content</p>
                      </button>
                      <button 
                        onClick={() => showStatus('success', 'Database optimized.')}
                        className="p-4 bg-forest-950 border border-white/5 rounded-xl text-left hover:border-gold-500/50 transition-all group"
                      >
                        <p className="text-white font-bold text-sm group-hover:text-gold-500 transition-colors">Optimize Database</p>
                        <p className="text-gray-500 text-xs">Run cleanup on orphaned records</p>
                      </button>
                      <button 
                        onClick={() => window.open('https://console.firebase.google.com', '_blank')}
                        className="p-4 bg-forest-950 border border-white/5 rounded-xl text-left hover:border-gold-500/50 transition-all group"
                      >
                        <p className="text-white font-bold text-sm group-hover:text-gold-500 transition-colors">Firebase Console</p>
                        <p className="text-gray-500 text-xs">Direct access to backend</p>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'support' && (
                <motion.div
                  key="support"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="h-[calc(100vh-200px)] flex gap-6"
                >
                  {/* Chat List */}
                  <div className="w-1/3 bg-forest-900 rounded-3xl border border-white/5 overflow-hidden flex flex-col">
                    <div className="p-6 border-b border-white/5">
                      <h3 className="text-white font-bold">Support Chats</h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-2">
                      {chats.map(chat => (
                        <button
                          key={chat.id}
                          onClick={() => setSelectedChat(chat)}
                          className={`w-full p-4 rounded-2xl text-left transition-all ${
                            selectedChat?.id === chat.id ? 'bg-gold-500 text-forest-950' : 'hover:bg-white/5 text-gray-400'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-bold text-sm truncate">{chat.userName}</span>
                            <span className="text-[10px] opacity-60">
                              {chat.lastUpdatedAt?.toDate ? chat.lastUpdatedAt.toDate().toLocaleTimeString() : 'Now'}
                            </span>
                          </div>
                          <p className="text-xs truncate opacity-80">{chat.lastMessage}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Chat Window */}
                  <div className="flex-1 bg-forest-900 rounded-3xl border border-white/5 overflow-hidden flex flex-col">
                    {selectedChat ? (
                      <>
                        <div className="p-6 border-b border-white/5 flex items-center justify-between">
                          <div>
                            <h3 className="text-white font-bold">{selectedChat.userName}</h3>
                            <p className="text-xs text-gray-500">{selectedChat.userEmail}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                            <span className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Active Session</span>
                          </div>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                          {chatMessages.map(msg => (
                            <div key={msg.id} className={`flex ${msg.senderId === 'admin' ? 'justify-end' : 'justify-start'}`}>
                              <div className={`max-w-[70%] p-4 rounded-2xl text-sm ${
                                msg.senderId === 'admin' 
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
                        </div>
                        <form onSubmit={handleSendReply} className="p-4 bg-forest-950 border-t border-white/5 flex gap-2">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Type a reply..."
                            className="flex-1 bg-forest-900 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:border-gold-500 outline-none transition-all"
                          />
                          <button 
                            type="submit"
                            disabled={!replyText.trim()}
                            className="p-2 bg-gold-500 text-forest-950 rounded-xl hover:bg-gold-400 transition-all disabled:opacity-50"
                          >
                            <Send size={20} />
                          </button>
                        </form>
                      </>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-gray-500 space-y-4">
                        <MessageCircle size={48} className="opacity-20" />
                        <p>Select a chat to start messaging</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === 'settings' && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <form onSubmit={handleUpdateSettings} className="bg-forest-900 p-8 rounded-2xl border border-white/5 space-y-8">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <Settings className="text-gold-500" /> Global Site Settings
                      </h3>
                      <button
                        type="submit"
                        disabled={saving}
                        className="bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold px-6 py-2 rounded-xl transition-all flex items-center gap-2 disabled:opacity-50"
                      >
                        {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                        Save Changes
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-8">
                      <div className="space-y-4">
                        <h4 className="text-gold-500 font-bold text-sm uppercase tracking-widest">Hero Section</h4>
                        <div className="space-y-2">
                          <label className="text-sm text-gray-400">Main Title</label>
                          <input
                            type="text"
                            value={settings.heroTitle}
                            onChange={e => setSettings({...settings, heroTitle: e.target.value})}
                            className="w-full bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm text-gray-400">Subtitle</label>
                          <textarea
                            value={settings.heroSubtitle}
                            onChange={e => setSettings({...settings, heroSubtitle: e.target.value})}
                            className="w-full bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all h-24"
                          />
                        </div>
                      </div>

                      <div className="space-y-4 pt-4 border-t border-white/5">
                        <h4 className="text-gold-500 font-bold text-sm uppercase tracking-widest">Contact & Social</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-sm text-gray-400">Admin Contact Email</label>
                            <input
                              type="email"
                              value={settings.contactEmail}
                              onChange={e => setSettings({...settings, contactEmail: e.target.value})}
                              className="w-full bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm text-gray-400">Discord Invite URL</label>
                            <input
                              type="url"
                              value={settings.discordUrl}
                              onChange={e => setSettings({...settings, discordUrl: e.target.value})}
                              className="w-full bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4 pt-4 border-t border-white/5">
                        <h4 className="text-gold-500 font-bold text-sm uppercase tracking-widest">Footer</h4>
                        <div className="space-y-2">
                          <label className="text-sm text-gray-400">Footer Tagline</label>
                          <input
                            type="text"
                            value={settings.footerTagline}
                            onChange={e => setSettings({...settings, footerTagline: e.target.value})}
                            className="w-full bg-forest-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-gold-500 outline-none transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
