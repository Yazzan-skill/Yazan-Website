import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, ExternalLink, Filter, Video, Film, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useTranslation } from '../contexts/TranslationContext';

interface Project {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  category: 'short-form' | 'long-form';
  createdAt: any;
}

function getEmbedUrl(url: string) {
  // YouTube
  const ytMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1`;

  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;

  return url;
}

function ProjectCard({ project, index, onPlay }: { project: Project, index: number, onPlay: (p: Project) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      className="group relative rounded-3xl overflow-hidden bg-forest-700 aspect-video block border border-forest-700/50 cursor-pointer"
      onClick={() => onPlay(project)}
    >
      <img 
        src={project.thumbnailUrl} 
        alt={project.title}
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
      />
      
      {/* Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-forest-900 via-forest-900/40 to-transparent opacity-80 group-hover:opacity-90 transition-opacity duration-300" />
      
      {/* Content */}
      <div className="absolute inset-0 p-6 flex flex-col justify-end transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
        <div className="text-gold-400 text-sm font-medium mb-2 uppercase tracking-wider">{project.category.replace('-', ' ')}</div>
        <h3 className="text-2xl font-display font-bold text-white mb-4">{project.title}</h3>
        
        <div className="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-100">
          <div className="w-12 h-12 rounded-full bg-gold-500 flex items-center justify-center text-forest-900 hover:bg-gold-400 transition-colors shadow-lg">
            <Play size={20} className="ml-1" />
          </div>
          <a 
            href={project.videoUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="w-12 h-12 rounded-full bg-forest-700/80 backdrop-blur flex items-center justify-center text-white hover:bg-forest-500 transition-colors border border-forest-500/50"
          >
            <ExternalLink size={20} />
          </a>
        </div>
      </div>
    </motion.div>
  );
}

export default function Projects() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'all' | 'short-form' | 'long-form'>('all');
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'projects'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredProjects = filter === 'all' 
    ? projects 
    : projects.filter(p => p.category === filter);

  return (
    <div className="min-h-screen bg-forest-900 pt-32 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h1 className="text-5xl md:text-7xl font-display font-bold mb-6 text-white">
            {t('projects.title').split(' ')[0]} <span className="text-gold-500">{t('projects.title').split(' ')[1]}</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            {t('projects.subtitle')}
          </p>
        </motion.div>

        {/* Filter */}
        <div className="flex justify-center gap-4 mb-16 flex-wrap">
          {[
            { id: 'all', label: 'All Works', icon: Filter },
            { id: 'short-form', label: 'Short-form', icon: Video },
            { id: 'long-form', label: 'Long-form', icon: Film },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFilter(item.id as any)}
              className={`flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all ${
                filter === item.id 
                  ? 'bg-gold-500 text-forest-950' 
                  : 'bg-forest-800 text-gray-400 hover:text-white border border-white/5'
              }`}
            >
              <item.icon size={16} />
              {item.label}
            </button>
          ))}
        </div>

        {/* Projects Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="aspect-video bg-forest-800 animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((project, index) => (
                <div key={project.id}>
                  <ProjectCard project={project} index={index} onPlay={setSelectedProject} />
                </div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Video Modal */}
        <AnimatePresence>
          {selectedProject && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/95 backdrop-blur-sm"
              onClick={() => setSelectedProject(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full max-w-6xl aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => setSelectedProject(null)}
                  className="absolute top-6 right-6 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                >
                  <X size={24} />
                </button>
                <iframe
                  src={getEmbedUrl(selectedProject.videoUrl)}
                  className="w-full h-full border-none"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {!loading && filteredProjects.length === 0 && (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg italic">No projects found in this category.</p>
          </div>
        )}

        {/* CTA */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-32 text-center bg-forest-700/30 border border-forest-500/30 rounded-3xl p-12 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gold-500 to-transparent opacity-50" />
          <h2 className="text-3xl md:text-5xl font-display font-bold mb-6 text-white">Ready to start your project?</h2>
          <p className="text-gray-400 mb-8 max-w-xl mx-auto text-lg">Let's collaborate and create something extraordinary that elevates your brand.</p>
          <motion.div 
            whileHover={{ scale: 1.05 }} 
            whileTap={{ scale: 0.95 }}
            animate={{ 
              boxShadow: ["0px 0px 20px -5px rgba(253,197,0,0.4)", "0px 0px 40px 5px rgba(253,197,0,0.6)", "0px 0px 20px -5px rgba(253,197,0,0.4)"] 
            }} 
            transition={{ boxShadow: { duration: 2.5, repeat: Infinity, ease: "easeInOut" } }}
            className="inline-block rounded-full"
          >
            <Link to="/contact" className="inline-block px-8 py-4 bg-gold-500 hover:bg-gold-400 text-forest-900 font-bold rounded-full transition-colors">
              Get in Touch
            </Link>
          </motion.div>
        </motion.div>

      </div>
    </div>
  );
}
