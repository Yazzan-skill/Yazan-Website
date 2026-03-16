import { motion } from 'motion/react';
import { PenTool, MonitorPlay, Scissors, Layers, Wand2, MousePointer2, Figma, Video } from 'lucide-react';

const icons = [
  { Icon: Figma, size: 48, color: "text-pink-500", initialX: "10%", initialY: "20%", duration: 15 },
  { Icon: Video, size: 64, color: "text-gold-500", initialX: "80%", initialY: "15%", duration: 18 },
  { Icon: Scissors, size: 40, color: "text-cyan-500", initialX: "25%", initialY: "70%", duration: 20 },
  { Icon: PenTool, size: 56, color: "text-violet-500", initialX: "75%", initialY: "65%", duration: 17 },
  { Icon: Layers, size: 50, color: "text-fuchsia-500", initialX: "45%", initialY: "40%", duration: 22 },
  { Icon: MonitorPlay, size: 72, color: "text-blue-500", initialX: "15%", initialY: "85%", duration: 25 },
  { Icon: Wand2, size: 44, color: "text-purple-500", initialX: "85%", initialY: "85%", duration: 19 },
  { Icon: MousePointer2, size: 36, color: "text-sky-500", initialX: "50%", initialY: "10%", duration: 16 },
];

export default function FloatingBackground() {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-forest-900">
      {/* Ambient glowing orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-gold-500/10 blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-violet-500/10 blur-[120px]" />
      <div className="absolute top-[40%] left-[40%] w-[30%] h-[30%] rounded-full bg-fuchsia-500/5 blur-[100px]" />

      {/* Floating 3D-like Icons */}
      {icons.map((item, index) => {
        const { Icon, size, color, initialX, initialY, duration } = item;
        return (
          <motion.div
            key={index}
            className={`absolute ${color} opacity-30 drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]`}
            style={{ left: initialX, top: initialY }}
            animate={{
              y: ["-20px", "20px", "-20px"],
              x: ["-15px", "15px", "-15px"],
              rotate: [0, 10, -10, 0],
              scale: [1, 1.05, 1],
            }}
            transition={{
              duration: duration,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <div className="relative">
              {/* Glassmorphism effect on the icon wrapper */}
              <div className="absolute inset-0 blur-md opacity-50 bg-current rounded-full" />
              <Icon size={size} strokeWidth={1.5} className="relative z-10 drop-shadow-2xl" />
            </div>
          </motion.div>
        );
      })}
      
      {/* Grid overlay for UI/UX feel */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
    </div>
  );
}
