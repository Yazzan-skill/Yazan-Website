import { Link } from 'react-router-dom';
import { Instagram, Youtube, MessageSquare } from 'lucide-react';
import { useTranslation } from '../contexts/TranslationContext';

export default function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="bg-forest-900 border-t border-forest-700/50 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center gap-3 mb-6 group">
              <img 
                src="/logo.png" 
                alt="Yazan Logo" 
                className="w-10 h-10 object-contain"
              />
              <span className="font-display font-bold text-xl tracking-tight text-white">
                YAZ<span className="text-gold-500">AN</span>
              </span>
            </Link>
            <p className="text-gray-400 max-w-md leading-relaxed">
              {t('footer.tagline')}
            </p>
          </div>
          
          <div>
            <h3 className="font-display font-semibold text-white mb-6 uppercase tracking-wider text-sm">{t('footer.nav')}</h3>
            <ul className="space-y-4">
              <li><Link to="/" className="text-gray-400 hover:text-gold-500 transition-colors">{t('nav.home')}</Link></li>
              <li><Link to="/projects" className="text-gray-400 hover:text-gold-500 transition-colors">{t('nav.projects')}</Link></li>
              <li><Link to="/ai" className="text-gray-400 hover:text-gold-500 transition-colors">{t('nav.ai')}</Link></li>
              <li><Link to="/contact" className="text-gray-400 hover:text-gold-500 transition-colors">{t('nav.contact')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-semibold text-white mb-6 uppercase tracking-wider text-sm">{t('footer.connect')}</h3>
            <div className="flex gap-4">
              <a href="https://www.instagram.com/yzn.video/" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-forest-700 flex items-center justify-center text-gray-300 hover:bg-gold-500 hover:text-forest-900 transition-all">
                <Instagram size={18} />
              </a>
              <a href="https://youtube.com/@yzn_video?si=fVPiBIGoBX8LcCgc" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-forest-700 flex items-center justify-center text-gray-300 hover:bg-gold-500 hover:text-forest-900 transition-all">
                <Youtube size={18} />
              </a>
              <a href="https://discord.gg/3v2qcVz9" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-forest-700 flex items-center justify-center text-gray-300 hover:bg-gold-500 hover:text-forest-900 transition-all">
                <MessageSquare size={18} />
              </a>
            </div>
          </div>
        </div>
        
        <div className="border-t border-forest-700/50 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-500 text-sm">
            &copy; {new Date().getFullYear()} Yazan Editing. All rights reserved.
          </p>
          <div className="flex gap-6 text-sm text-gray-500">
            <a href="#" className="hover:text-gray-300 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-gray-300 transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
