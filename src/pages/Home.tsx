import { motion } from 'motion/react';
import { ArrowRight, Play, Video, Sparkles, ChevronRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useTranslation } from '../contexts/TranslationContext';

export default function Home() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState({
    heroTitle: 'Bringing Your Vision to Life',
    heroSubtitle: "I'm a professional video editor specializing in high-impact commercials, engaging YouTube content, and cinematic storytelling that captivates audiences."
  });

  useEffect(() => {
    const fetchSettings = async () => {
      const settingsDoc = await getDoc(doc(db, 'site_settings', 'global'));
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        setSettings({
          heroTitle: data.heroTitle || 'Bringing Your Vision to Life',
          heroSubtitle: data.heroSubtitle || "I'm a professional video editor specializing in high-impact commercials, engaging YouTube content, and cinematic storytelling that captivates audiences."
        });
      }
    };
    fetchSettings();
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
  };

  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center pt-20 pb-32 px-4 sm:px-6 lg:px-8">
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-[30%] -right-[10%] w-[70%] h-[70%] rounded-full bg-forest-700/30 blur-[120px]" />
          <div className="absolute -bottom-[20%] -left-[10%] w-[60%] h-[60%] rounded-full bg-gold-500/10 blur-[100px]" />
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 max-w-5xl mx-auto text-center"
        >
          <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-forest-700/50 border border-forest-500/30 text-gold-400 text-sm font-medium mb-8">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-gold-500"></span>
            </span>
            Available for Freelance Projects
          </motion.div>

          <motion.h1 variants={itemVariants} className="text-5xl md:text-7xl lg:text-8xl font-display font-bold tracking-tight mb-8 leading-[1.1] text-white">
            {settings.heroTitle}
          </motion.h1>

          <motion.p variants={itemVariants} className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto mb-12 leading-relaxed">
            {settings.heroSubtitle}
          </motion.p>

          <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <motion.div 
              whileHover={{ scale: 1.05 }} 
              whileTap={{ scale: 0.95 }}
              animate={{ 
                boxShadow: ["0px 0px 20px -5px rgba(253,197,0,0.4)", "0px 0px 40px 5px rgba(253,197,0,0.6)", "0px 0px 20px -5px rgba(253,197,0,0.4)"] 
              }} 
              transition={{ boxShadow: { duration: 2.5, repeat: Infinity, ease: "easeInOut" } }}
              className="w-full sm:w-auto rounded-full"
            >
              <Link
                to="/projects"
                className="w-full px-8 py-4 bg-gold-500 hover:bg-gold-400 text-forest-900 font-bold rounded-full transition-colors flex items-center justify-center gap-2"
              >
                View My Work
                <ArrowRight size={20} />
              </Link>
            </motion.div>
            <motion.button 
              whileHover={{ scale: 1.05, backgroundColor: "#3A7D44" }} 
              whileTap={{ scale: 0.95 }}
              className="w-full sm:w-auto px-8 py-4 bg-forest-700 text-white font-semibold rounded-full transition-colors flex items-center justify-center gap-3 group border border-forest-500/50"
            >
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-white/20 transition-colors">
                <Play size={14} className="ml-1 text-gold-400" />
              </div>
              Showreel 2026
            </motion.button>
          </motion.div>
        </motion.div>
      </section>

      {/* Services Section */}
      <section className="py-24 bg-forest-900 border-t border-forest-700/30 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-6 text-white">Expertise & Services</h2>
            <p className="text-gray-400 max-w-2xl mx-auto text-lg">Delivering premium post-production services tailored to your brand's unique voice and goals.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { title: 'Commercial Editing', desc: 'High-end edits for brands, products, and campaigns designed to convert.' },
              { title: 'Content Creation', desc: 'Engaging, fast-paced edits optimized for YouTube, TikTok, and Instagram Reels.' },
              { title: 'Color Grading', desc: 'Professional color correction and grading to give your footage a cinematic look.' }
            ].map((service, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="bg-forest-700/20 border border-forest-700/50 p-8 rounded-3xl hover:bg-forest-700/40 transition-colors group"
              >
                <div className="w-14 h-14 bg-forest-700 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  <Star className="text-gold-500" size={28} />
                </div>
                <h3 className="text-2xl font-display font-semibold mb-4 text-white">{service.title}</h3>
                <p className="text-gray-400 leading-relaxed">{service.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof / Stats */}
      <section className="py-20 bg-gold-500 text-forest-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-8 text-center">
            {[
              { label: 'Projects Completed', value: '+25' },
              { label: 'Happy Clients', value: '+5' },
              { label: 'Years Experience', value: '6+' },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
              >
                <div className="text-4xl md:text-5xl font-display font-bold mb-2">{stat.value}</div>
                <div className="font-medium text-forest-900/80 uppercase tracking-wider text-sm">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
