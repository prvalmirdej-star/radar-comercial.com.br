import React from 'react';
import { LucideIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface StatCardProps {
  label: string;
  value: string;
  trend?: string;
  icon: LucideIcon;
  trendType?: 'up' | 'down';
  onFocus?: () => void;
  isFocused?: boolean;
  isFlash?: boolean;
}

export const StatCard = ({ label, value, trend, icon: Icon, trendType = 'up', onFocus, isFocused, isFlash }: StatCardProps) => (
  <div 
    onClick={onFocus}
    className={cn(
      "glass-card p-6 rounded-2xl flex flex-col gap-2 transition-all duration-300 cursor-pointer relative overflow-hidden",
      isFocused ? "ring-2 ring-secondary scale-105 shadow-2xl z-10" : "hover:scale-[1.02]",
      isFlash && "border-secondary/50 shadow-[0_0_30px_rgba(234,179,8,0.2)]"
    )}
  >
    {/* Local Flash Overlay */}
    <AnimatePresence>
      {isFlash && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.15 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-secondary z-0 pointer-events-none"
        />
      )}
    </AnimatePresence>
    <div className="flex justify-between items-start">
      <div className="p-2 bg-slate-800/50 rounded-lg text-secondary">
        <Icon size={24} />
      </div>
      {trend && (
        <span className={cn(
          "text-xs font-bold px-2 py-1 rounded-full",
          trendType === 'up' ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
        )}>
          {trend}
        </span>
      )}
    </div>
    <div className="mt-2">
      <p className="text-slate-400 text-sm font-medium">{label}</p>
      <h3 className="text-2xl font-bold text-white mt-1">{value}</h3>
    </div>
  </div>
);
