import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, LogOut, User, LogIn, Settings } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../contexts/TranslationContext';
import LanguageSelector from './LanguageSelector';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const { user, profile, logout, signInWithGoogle, isSigningIn } = useAuth();
  const { t } = useTranslation();

  const links = [
    { name: t('nav.home'), path: '/' },
    { name: t('nav.projects'), path: '/projects' },
    { name: t('nav.ai'), path: '/ai' },
    { name: t('nav.contact'), path: '/contact' },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Sign in error:", error);
    }
  };

  const isAdmin = user?.email === 'yazansabik@gmail.com';

  return (
    <nav className="fixed top-0 w-full z-50 bg-forest-900/80 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link to="/" className="flex items-center gap-3 group">
            <img 
              src="/logo.png" 
              alt="Yazan Logo" 
              className="w-10 h-10 object-contain"
            />
            <span className="font-display font-bold text-xl tracking-tight text-white group-hover:text-gold-400 transition-colors">
              YAZ<span className="text-gold-500">AN</span>
            </span>
          </Link>

          <div className="flex items-center gap-4 md:gap-6">
            {/* Custom Language Selector */}
            <LanguageSelector />

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center gap-6">
              {links.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className="relative text-sm font-medium tracking-wide uppercase"
                >
                  <span className={`transition-colors duration-300 ${location.pathname === link.path ? 'text-gold-500' : 'text-gray-300 hover:text-white'}`}>
                    {link.name}
                  </span>
                  {location.pathname === link.path && (
                    <motion.div
                      layoutId="underline"
                      className="absolute -bottom-2 left-0 right-0 h-0.5 bg-gold-500"
                    />
                  )}
                </Link>
              ))}
              
              {isAdmin && (
                <Link
                  to="/admin"
                  className={`relative text-sm font-medium tracking-wide uppercase transition-colors duration-300 ${location.pathname === '/admin' ? 'text-gold-500' : 'text-gray-300 hover:text-white'}`}
                >
                  <Settings size={18} className="inline-block mr-1" />
                  Admin
                </Link>
              )}
              
              {user ? (
                <div className="flex items-center gap-4 ml-2 pl-4 border-l border-forest-700">
                  <Link to="/profile" className="flex items-center gap-2 group">
                    {profile?.photoURL ? (
                      <img src={profile.photoURL} alt="Profile" className="w-8 h-8 rounded-full border border-gold-500/50 group-hover:border-gold-500 transition-all" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-forest-700 flex items-center justify-center border border-gold-500/50 group-hover:border-gold-500 transition-all">
                        <User size={16} className="text-gold-500" />
                      </div>
                    )}
                    <span className="text-xs font-bold text-gray-400 group-hover:text-white transition-colors hidden lg:inline">
                      {profile?.name || user.displayName}
                    </span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="text-gray-400 hover:text-white transition-colors flex items-center gap-2 text-sm font-medium"
                  >
                    <LogOut size={18} />
                    <span className="hidden lg:inline">Logout</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  className="flex items-center gap-2 px-5 py-2 bg-gold-500 hover:bg-gold-400 disabled:opacity-50 text-forest-900 font-bold rounded-full transition-all duration-300 transform hover:scale-105"
                >
                  <LogIn size={18} />
                  {isSigningIn ? 'Signing In...' : 'Sign In'}
                </button>
              )}
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="text-gray-300 hover:text-white focus:outline-none"
              >
                {isOpen ? <X size={28} /> : <Menu size={28} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-forest-900 border-b border-forest-700/50 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-2">
              {links.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsOpen(false)}
                  className={`block px-3 py-3 rounded-md text-base font-medium ${
                    location.pathname === link.path
                      ? 'bg-forest-700 text-gold-500'
                      : 'text-gray-300 hover:bg-forest-700/50 hover:text-white'
                  }`}
                >
                  {link.name}
                </Link>
              ))}

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setIsOpen(false)}
                  className={`block px-3 py-3 rounded-md text-base font-medium ${
                    location.pathname === '/admin'
                      ? 'bg-forest-700 text-gold-500'
                      : 'text-gray-300 hover:bg-forest-700/50 hover:text-white'
                  }`}
                >
                  <Settings size={20} className="inline-block mr-2" />
                  Admin Dashboard
                </Link>
              )}
              
              <div className="pt-4 mt-4 border-t border-forest-700/50">
                {user ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-3 py-3 rounded-md text-base font-medium text-gray-300 hover:bg-forest-700/50 hover:text-white transition-colors"
                    >
                      {profile?.photoURL ? (
                        <img src={profile.photoURL} alt="Profile" className="w-8 h-8 rounded-full border border-gold-500/50" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-forest-700 flex items-center justify-center border border-gold-500/50">
                          <User size={16} className="text-gold-500" />
                        </div>
                      )}
                      <span className="truncate">{profile?.name || user.displayName || user.email}</span>
                    </Link>
                    <button
                      onClick={() => {
                        setIsOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-3 rounded-md text-base font-medium text-red-400 hover:bg-forest-700/50 hover:text-red-300 transition-colors"
                    >
                      <LogOut size={20} />
                      Logout
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      handleSignIn();
                    }}
                    disabled={isSigningIn}
                    className="w-full flex items-center justify-center gap-2 px-3 py-4 bg-gold-500 disabled:opacity-50 text-forest-900 font-bold rounded-xl transition-colors"
                  >
                    <LogIn size={20} />
                    {isSigningIn ? 'Signing In...' : 'Sign In with Google'}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
