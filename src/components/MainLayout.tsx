import React, { useState } from 'react';
import { 
  BarChart3, 
  LogOut, 
  Menu, 
  ChevronLeft, 
  ChevronRight, 
  Maximize2, 
  Minimize2,
  Search,
  Bell,
  Settings,
  Plus,
  Users,
  MapPin,
  X,
  MessageCircle,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { User, UserRole, Notification } from '../types';
import { SidebarItem } from './SidebarItem';

interface MainLayoutProps {
  children: React.ReactNode;
  currentUser: User;
  activeTab: string;
  onTabChange: (tab: any) => void;
  onLogout: () => void;
  onUserUpdate: (user: User) => void;
  notifications?: Notification[];
  isNavigating?: boolean;
}

export const MainLayout = ({ 
  children, 
  currentUser, 
  activeTab, 
  onTabChange, 
  onLogout,
  onUserUpdate,
  notifications = [],
  isNavigating = false
}: MainLayoutProps) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isZenMode, setIsZenMode] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const toggleSidebar = () => setIsSidebarCollapsed(!isSidebarCollapsed);
  const toggleZenMode = () => setIsZenMode(!isZenMode);

  const [clickedTab, setClickedTab] = useState<string | null>(null);
  const handleTabClick = (tab: string) => {
    setClickedTab(tab);
    setTimeout(() => {
      setClickedTab(null);
      onTabChange(tab);
    }, 400);
  };

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden text-slate-100 font-sans selection:bg-secondary/30 selection:text-secondary">
      {/* Sidebar - Desktop Only */}
      <AnimatePresence mode="popLayout">
        {!isZenMode && (
          <motion.aside 
            initial={{ x: -300, opacity: 0 }}
            animate={{ 
              x: 0, 
              opacity: 1,
              width: isSidebarCollapsed ? 80 : 280 
            }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={cn(
              "hidden md:flex border-r border-white/[0.05] flex-col p-6 bg-slate-900/20 backdrop-blur-3xl relative z-40 transition-all duration-300 shadow-2xl",
            )}
          >
            {/* Header / Logo */}
            <div className={cn("flex flex-col items-center gap-2 mb-10 mt-2", isSidebarCollapsed && "mb-14")}>
              <div className={cn("bg-secondary rounded-2xl flex items-center justify-center text-slate-950 transition-all shadow-[0_0_30px_rgba(234,179,8,0.2)] rotate-3", isSidebarCollapsed ? "w-10 h-10" : "w-14 h-14")}>
                <BarChart3 size={isSidebarCollapsed ? 20 : 32} />
              </div>
              {!isSidebarCollapsed && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center mt-2"
                >
                  <h1 className="text-xl font-black tracking-tighter text-white italic leading-none">ATENDE<span className="text-secondary">PRO</span></h1>
                  <p className="text-[9px] uppercase tracking-[0.3em] text-slate-500 font-bold mt-1">Sono Show Móveis</p>
                </motion.div>
              )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 flex flex-col gap-2">
              <SidebarItem 
                icon={BarChart3} 
                label="Dashboard" 
                active={activeTab === 'dashboard'} 
                onClick={() => onTabChange('dashboard')} 
                collapsed={isSidebarCollapsed}
              />
              <SidebarItem 
                icon={Search} 
                label="Orçamentos" 
                active={activeTab === 'quotes'} 
                onClick={() => onTabChange('quotes')} 
                collapsed={isSidebarCollapsed}
              />
              <SidebarItem 
                icon={Plus} 
                label="Novo Cadastro" 
                active={activeTab === 'register'} 
                onClick={() => onTabChange('register')} 
                collapsed={isSidebarCollapsed}
              />
              {(currentUser.role === UserRole.MANAGER || currentUser.role === UserRole.SUPERVISOR) && (
                <SidebarItem 
                  icon={Users} 
                  label="Equipe" 
                  active={activeTab === 'team'} 
                  onClick={() => onTabChange('team')} 
                  collapsed={isSidebarCollapsed}
                />
              )}
              {currentUser.role === UserRole.SUPERVISOR && (
                <SidebarItem 
                  icon={MapPin} 
                  label="Filiais (Premium)" 
                  active={activeTab === 'stores'} 
                  onClick={() => alert("ACESSO BLOQUEADO: O acesso ao Painel de Filiais requer o Plano Enterprise.")} 
                  collapsed={isSidebarCollapsed}
                />
              )}
              {(currentUser.role === UserRole.MANAGER || currentUser.role === UserRole.SUPERVISOR) && (
                <SidebarItem 
                  icon={Settings} 
                  label="Configurações" 
                  active={activeTab === 'settings'} 
                  onClick={() => onTabChange('settings')} 
                  collapsed={isSidebarCollapsed}
                />
              )}
            </nav>

            {/* Sidebar Footer / User Profile */}
            <div className="mt-auto pt-6 border-t border-white/[0.05]">
               <div className={cn("flex items-center gap-3 px-2 mb-6", isSidebarCollapsed && "justify-center px-0")}>
                  <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center text-secondary font-black text-xl shrink-0 overflow-hidden ring-4 ring-slate-900 border-2 border-secondary/20 shadow-xl">
                    {currentUser.name.charAt(0)}
                  </div>
                  {!isSidebarCollapsed && (
                    <div className="flex flex-col overflow-hidden">
                      <p className="text-sm font-black text-white truncate">{currentUser.name}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase truncate">{currentUser.storeName || 'Loja Não Definida'}</p>
                      <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black italic">{currentUser.role === UserRole.SALES ? 'Consultor' : currentUser.role === UserRole.MANAGER ? 'Gerente' : 'Diretoria'}</p>
                    </div>
                  )}
               </div>

               {!isSidebarCollapsed && (
                 <div className="px-2 py-1 bg-slate-800/30 rounded-2xl mb-6 border border-white/[0.03]">
                    <select 
                      className="w-full bg-transparent border-none text-[10px] font-black text-secondary/80 uppercase tracking-[0.2em] p-2.5 outline-none cursor-pointer"
                      value={currentUser.role}
                      onChange={(e) => {
                        const newRole = e.target.value as UserRole;
                        if (newRole === UserRole.SUPERVISOR) {
                          alert("ACESSO PREMIUM: O perfil de Diretoria de Rede é uma funcionalidade exclusiva do Plano Enterprise.");
                          return;
                        }
                        onUserUpdate({...currentUser, role: newRole});
                      }}
                    >
                      <option className="bg-slate-900" value={UserRole.SALES}>Consultor</option>
                      <option className="bg-slate-900" value={UserRole.MANAGER}>Gerente</option>
                      <option className="bg-slate-900 text-slate-600" value={UserRole.SUPERVISOR} disabled>Diretoria (Plano Enterprise)</option>
                    </select>
                 </div>
               )}

               <button 
                onClick={onLogout}
                className={cn(
                  "w-full flex items-center gap-3 p-4 text-slate-500 hover:text-rose-400 text-xs font-black uppercase tracking-widest transition-all rounded-2xl hover:bg-rose-500/5",
                  isSidebarCollapsed && "justify-center"
                )}
              >
                {!isSidebarCollapsed && <span>Sair</span>}
                <LogOut size={18} />
              </button>
            </div>

            {/* Collapse Toggle Button */}
            <button 
              onClick={toggleSidebar}
              className="absolute -right-3 top-24 w-7 h-7 bg-slate-800 border border-white/10 rounded-full flex items-center justify-center text-slate-400 hover:text-white transition-all shadow-2xl z-50 group active:scale-90"
            >
              {isSidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className={cn(
        "flex-1 flex flex-col relative overflow-hidden transition-colors duration-500",
        isZenMode ? "bg-[#020617]" : "bg-[radial-gradient(circle_at_top_right,rgba(234,179,8,0.05),transparent_50%)]"
      )}>
        
        {/* Top Header / Workspace Bar */}
        <header className={cn(
          "h-20 border-b border-white/[0.05] flex items-center justify-between px-8 bg-slate-950/80 backdrop-blur-2xl z-30 transition-all duration-500",
          isZenMode ? "-translate-y-full opacity-0 h-0 p-0 overflow-hidden" : "translate-y-0 opacity-100"
        )}>
          <div className="flex items-center gap-6">
             {/* Mobile Logo Visibility */}
             <div className="md:hidden flex items-center gap-2">
                <div className="w-8 h-8 bg-secondary rounded-lg flex items-center justify-center text-slate-950 rotate-3 shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                   <BarChart3 size={18} />
                </div>
                <h1 className="text-lg font-black tracking-tighter text-white italic">ATENDE<span className="text-secondary">PRO</span></h1>
             </div>

             <div className="hidden md:flex items-center gap-2 text-slate-500 text-[10px] font-black uppercase tracking-[0.3em]">
               <span>SISTEMA</span>
               <ChevronRight size={12} className="text-slate-700" />
               <span className="text-secondary italic">{activeTab}</span>
             </div>
          </div>

          <div className="flex items-center gap-4">
             <div className="hidden lg:flex items-center gap-2 bg-slate-900/80 border border-white/[0.05] rounded-2xl px-5 py-2.5 focus-within:border-secondary/50 transition-all shadow-inner">
                <Search size={16} className="text-slate-600" />
                <input 
                  type="text" 
                  placeholder="Localizar orçamento ou cliente..." 
                  className="bg-transparent border-none text-xs text-white focus:outline-none w-64 placeholder:text-slate-600 font-medium"
                />
             </div>
             
             <div className="relative">
               <button 
                 onClick={() => setShowNotifications(!showNotifications)}
                 className={cn(
                   "w-12 h-12 rounded-2xl flex items-center justify-center text-slate-400 hover:text-white transition-all relative border border-white/[0.05] bg-slate-900/50 hover:bg-slate-800",
                   showNotifications && "text-secondary border-secondary/30 bg-secondary/5"
                 )}
               >
                  <Bell size={20} />
                  {notifications.length > 0 && (
                    <span className="absolute top-3 right-3 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-slate-950 animate-pulse" />
                  )}
               </button>

               <AnimatePresence>
                 {showNotifications && (
                   <>
                     {/* Backdrop for focus and to prevent "mixing" UI */}
                     <motion.div 
                       initial={{ opacity: 0 }}
                       animate={{ opacity: 1 }}
                       exit={{ opacity: 0 }}
                       onClick={() => setShowNotifications(false)}
                       className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100]"
                     />

                     {/* Notification Drawer (Painel Lateral) */}
                     <motion.div 
                       initial={{ x: '100%', opacity: 1 }}
                       animate={{ x: 0, opacity: 1 }}
                       exit={{ x: '100%', opacity: 1 }}
                       transition={{ type: "spring", damping: 25, stiffness: 200 }}
                       className="fixed top-0 right-0 h-full w-full max-w-sm bg-slate-900 border-l border-slate-800 shadow-3xl z-[101] flex flex-col"
                     >
                       <div className="p-8 border-b border-white/[0.03] flex justify-between items-center bg-slate-950/50">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center text-secondary">
                               <Bell size={18} />
                            </div>
                            <h4 className="text-xl font-black text-white uppercase tracking-tighter italic">Retornos Agendados</h4>
                          </div>
                          <div className="flex items-center gap-2">
                             <button 
                               title="Novo Lembrete"
                               className="w-10 h-10 rounded-full bg-secondary text-slate-950 flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-lg"
                               onClick={() => {
                                 const msg = prompt("Digite seu lembrete:");
                                 if(msg) alert("Lembrete salvo com sucesso!");
                               }}
                             >
                                <Plus size={20} />
                             </button>
                             <button onClick={() => setShowNotifications(false)} className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-all hover:rotate-90">
                               <X size={20} />
                             </button>
                          </div>
                       </div>


                       <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                          {notifications.length > 0 ? (
                            <div className="flex flex-col gap-4">
                              <div className="flex items-center gap-2 mb-2">
                                 <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
                                 <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Prioridades para Hoje</p>
                              </div>
                              {notifications.map(notif => (
                                <motion.div 
                                  key={notif.id} 
                                  whileHover={{ x: -4 }}
                                  className="p-5 bg-slate-800/20 border border-white/[0.03] rounded-3xl group cursor-pointer hover:border-secondary/30 transition-all"
                                >
                                  <div className="flex gap-4">
                                     <div className={cn(
                                       "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg",
                                       notif.type === 'warning' ? "bg-amber-500/10 text-amber-500" : 
                                       notif.type === 'success' ? "bg-emerald-500/10 text-emerald-500" : "bg-blue-500/10 text-blue-500"
                                     )}>
                                        <Clock size={22} />
                                     </div>
                                     <div className="flex flex-col gap-1 flex-1">
                                        <div className="flex justify-between items-start gap-2">
                                          <p className="font-bold text-white group-hover:text-secondary transition-colors">{notif.title}</p>
                                          {notif.link ? (
                                            <a 
                                              href={notif.link}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="w-10 h-10 flex items-center justify-center text-emerald-400 bg-emerald-500/10 rounded-xl hover:scale-110 active:scale-95 transition-all shadow-lg"
                                              onClick={(e) => e.stopPropagation()}
                                            >
                                              <MessageCircle size={18} />
                                            </a>
                                          ) : (
                                            <button 
                                              className="w-10 h-10 flex items-center justify-center text-slate-500 bg-white/5 rounded-xl opacity-50 cursor-not-allowed"
                                              onClick={(e) => e.stopPropagation()}
                                            >
                                              <MessageCircle size={18} />
                                            </button>
                                          )}
                                        </div>
                                        <p className="text-sm text-slate-400 font-medium leading-relaxed pr-2">{notif.description}</p>
                                        <div className="flex items-center gap-2 mt-2">
                                           <span className="text-[10px] text-secondary font-black uppercase tracking-widest bg-secondary/10 px-2 py-0.5 rounded-md">{notif.timestamp}</span>
                                           <span className="text-[10px] text-slate-600 font-bold">• Pendente</span>
                                        </div>
                                     </div>
                                  </div>
                                </motion.div>
                              ))}
                            </div>
                          ) : (
                            <div className="h-full flex flex-col items-center justify-center gap-4 text-center opacity-40">
                               <Bell size={48} className="text-slate-600" />
                               <p className="text-slate-500 font-black uppercase text-xs tracking-widest">Tudo em dia!</p>
                            </div>
                          )}
                       </div>

                       {notifications.length > 0 && (
                         <div className="p-8 bg-slate-950 border-t border-white/[0.03]">
                            <button className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-2xl transition-all uppercase tracking-widest text-xs">
                              Marcar todas como lidas
                            </button>
                         </div>
                       )}
                     </motion.div>
                   </>
                 )}
               </AnimatePresence>

             </div>

             <button 
               onClick={toggleZenMode}
               className="p-2 text-slate-400 hover:text-secondary transition-colors"
               title="Focus Mode (Zen)"
             >
               <Maximize2 size={18} />
             </button>
          </div>
        </header>

        {/* Content Wrapper */}
        <div className={cn(
          "flex-1 overflow-y-auto custom-scrollbar relative",
          isZenMode ? "p-0" : "p-6 md:p-10 pb-24 md:pb-10" // Padding bottom on mobile for nav
        )}>
          {/* Zen mode exit button */}
          {isZenMode && (
            <button 
              onClick={toggleZenMode}
              className="fixed top-6 right-6 z-50 p-4 bg-slate-900/90 backdrop-blur-2xl border border-white/10 rounded-full text-slate-400 hover:text-secondary hover:border-secondary/50 transition-all group active:scale-95 shadow-3xl"
              title="Sair do Modo Foco"
            >
              <Minimize2 size={24} className="group-hover:scale-110 transition-transform" />
            </button>
          )}

          <div className={cn(
            "transition-all duration-500",
            isZenMode ? "max-w-full" : "max-w-7xl mx-auto"
          )}>
            {children}
          </div>
        </div>

        {/* Bottom Navigation for Mobile */}
        <div className="md:hidden fixed bottom-0 left-0 w-full h-20 bg-slate-950/90 backdrop-blur-2xl border-t border-white/[0.05] z-50 px-6 flex items-center justify-between">
           <button 
             onClick={() => handleTabClick('dashboard')}
             className={cn("flex flex-col items-center gap-1 transition-all relative overflow-hidden px-4 py-2 rounded-xl", activeTab === 'dashboard' ? "text-secondary" : "text-slate-500")}
           >
              <AnimatePresence>
                {clickedTab === 'dashboard' && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.15 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-secondary z-0 pointer-events-none"
                  />
                )}
              </AnimatePresence>
              <div className="relative z-10 flex flex-col items-center gap-1">
                <BarChart3 size={24} />
                <span className="text-[9px] font-black uppercase tracking-widest">Painel</span>
              </div>
           </button>
           <button 
             onClick={() => handleTabClick('quotes')}
             className={cn("flex flex-col items-center gap-1 transition-all relative overflow-hidden px-4 py-2 rounded-xl", activeTab === 'quotes' ? "text-secondary" : "text-slate-500")}
           >
              <AnimatePresence>
                {clickedTab === 'quotes' && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.15 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-secondary z-0 pointer-events-none"
                  />
                )}
              </AnimatePresence>
              <div className="relative z-10 flex flex-col items-center gap-1">
                <Search size={24} />
                <span className="text-[9px] font-black uppercase tracking-widest">Busca</span>
              </div>
           </button>
           <button 
             onClick={() => handleTabClick('register')}
             className="w-14 h-14 bg-secondary text-slate-950 rounded-2xl flex items-center justify-center -translate-y-6 shadow-[0_10px_30px_rgba(234,179,8,0.4)] active:scale-95 transition-all relative overflow-hidden"
           >
              <AnimatePresence>
                {clickedTab === 'register' && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.4 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-white z-0 pointer-events-none"
                  />
                )}
              </AnimatePresence>
              <Plus size={28} className="relative z-10" />
           </button>
           {(currentUser.role === UserRole.MANAGER || currentUser.role === UserRole.SUPERVISOR) && (
             <button 
               onClick={() => handleTabClick('team')}
               className={cn("flex flex-col items-center gap-1 transition-all relative overflow-hidden px-4 py-2 rounded-xl", activeTab === 'team' ? "text-secondary" : "text-slate-500")}
             >
                <AnimatePresence>
                  {clickedTab === 'team' && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.15 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-secondary z-0 pointer-events-none"
                    />
                  )}
                </AnimatePresence>
                <div className="relative z-10 flex flex-col items-center gap-1">
                  <Users size={24} />
                  <span className="text-[9px] font-black uppercase tracking-widest">Time</span>
                </div>
             </button>
           )}
           {(currentUser.role === UserRole.MANAGER || currentUser.role === UserRole.SUPERVISOR) && (
             <button 
               onClick={() => handleTabClick('settings')}
               className={cn("flex flex-col items-center gap-1 transition-all relative overflow-hidden px-4 py-2 rounded-xl", activeTab === 'settings' ? "text-secondary" : "text-slate-500")}
             >
                <AnimatePresence>
                  {clickedTab === 'settings' && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.15 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-secondary z-0 pointer-events-none"
                    />
                  )}
                </AnimatePresence>
                <div className="relative z-10 flex flex-col items-center gap-1">
                  <Settings size={24} />
                  <span className="text-[9px] font-black uppercase tracking-widest">Config</span>
                </div>
             </button>
           )}
        </div>
      </main>
    </div>
  );
};
