import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface SidebarItemProps {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
  collapsed?: boolean;
}

export const SidebarItem = ({ icon: Icon, label, active, onClick, collapsed }: SidebarItemProps) => {
  const [isFlash, setIsFlash] = React.useState(false);

  const handleClick = () => {
    setIsFlash(true);
    setTimeout(() => {
      setIsFlash(false);
      onClick();
    }, 400);
  };

  return (
    <button 
      onClick={handleClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative overflow-hidden",
        active 
          ? "bg-secondary text-slate-950 font-bold shadow-lg opacity-100" 
          : "text-slate-400 hover:bg-slate-800 hover:text-slate-100",
        collapsed && !active && "opacity-20 grayscale hover:opacity-100 hover:grayscale-0",
        collapsed && active && "shadow-[0_0_15px_rgba(234,179,8,0.4)]",
        collapsed && "justify-center px-0"
      )}
      title={collapsed ? label : undefined}
    >
      <AnimatePresence>
        {isFlash && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-secondary z-0 pointer-events-none"
          />
        )}
      </AnimatePresence>
      <div className="relative z-10 flex items-center gap-3">
        <Icon size={20} className={cn("shrink-0", active && "scale-110 transition-transform")} />
        {!collapsed && (
          <motion.span 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-sm font-medium whitespace-nowrap overflow-hidden italic font-black uppercase tracking-tighter"
          >
            {label}
          </motion.span>
        )}
      </div>
      
      {collapsed && active && (
         <motion.div 
           layoutId="active-indicator"
           className="absolute left-0 w-1 h-6 bg-slate-950 rounded-r-full"
         />
      )}
    </button>
  );
};
