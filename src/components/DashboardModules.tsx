import React, { useState } from 'react';
import { 
  ChevronDown, 
  ChevronUp, 
  Maximize2, 
  Minimize2, 
  MoreHorizontal 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface ModuleProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  onExpand?: () => void;
  isExpanded?: boolean;
  isFlash?: boolean;
}

export const DashboardModule = ({ title, subtitle, children, className, onExpand, isExpanded, isFlash }: ModuleProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <motion.div 
      layout
      className={cn(
        "glass-card rounded-3xl flex flex-col overflow-hidden transition-all duration-500",
        isExpanded ? "fixed inset-0 z-[60] rounded-none !m-0 !p-0 shadow-2xl bg-slate-950" : "relative shadow-lg",
        isFlash && "border-secondary/50 shadow-[0_0_30px_rgba(234,179,8,0.2)]",
        className
      )}
    >
      {/* Local Flash Overlay */}
      <AnimatePresence>
        {isFlash && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-secondary z-0 pointer-events-none"
          />
        )}
      </AnimatePresence>
      <div className={cn(
        "flex justify-between items-center p-6 border-b border-white/[0.03]",
        isExpanded && "pt-12 px-12"
      )}>
        <div className="flex flex-col">
          <h4 className={cn("font-black text-white tracking-tight uppercase", isExpanded ? "text-3xl" : "text-lg")}>{title}</h4>
          {subtitle && <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{subtitle}</p>}
        </div>
        
        <div className="flex items-center gap-2">
           {!isExpanded && (
             <button 
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-2 text-slate-500 hover:text-white transition-colors"
             >
               {isCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
             </button>
           )}
           <button 
            onClick={onExpand}
            className="p-2 text-slate-500 hover:text-secondary transition-colors"
           >
             {isExpanded ? <Minimize2 size={24} /> : <Maximize2 size={18} />}
           </button>
           <button className="p-2 text-slate-500 hover:text-white transition-colors">
             <MoreHorizontal size={18} />
           </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!isCollapsed && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: isExpanded ? '100%' : 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex-1 min-h-0"
          >
            <div className={cn(
              "p-6 h-full", 
              isExpanded ? "px-12 pb-12 overflow-y-auto" : ""
            )}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export const ExpandableSection = ({ title, children, defaultOpen = false }: { title: string, children: React.ReactNode, defaultOpen?: boolean }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="flex flex-col border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/10">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex justify-between items-center p-4 hover:bg-slate-800/30 transition-all text-left group"
      >
        <span className="font-bold text-sm text-slate-300 group-hover:text-white">{title}</span>
        <ChevronDown size={18} className={cn("text-slate-500 transition-transform duration-300", isOpen && "rotate-180")} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <div className="p-4 pt-0">
               {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
