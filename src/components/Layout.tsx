import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import FloatingBackground from './FloatingBackground';
import SupportChat from './SupportChat';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-forest-900 text-white selection:bg-gold-500 selection:text-forest-900 relative">
      <FloatingBackground />
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow pt-20">
          <Outlet />
        </main>
        <Footer />
        <SupportChat />
      </div>
    </div>
  );
}
