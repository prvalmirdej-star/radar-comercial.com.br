/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  FileText, 
  TrendingUp, 
  Plus, 
  MessageCircle, 
  Clock, 
  BarChart3, 
  MapPin, 
  ChevronRight,
  TrendingDown,
  AlertCircle,
  Search,
  CheckCircle2,
  Calendar,
  Zap,
  X,
  User as UserIcon,
  Smartphone,
  ShieldCheck,
  Check,
  LogOut,
  Store,
  Trash2,
  Loader2,
  Share2,
  Copy,
  ExternalLink,
  PlusCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { formatCurrency, getWhatsAppLink, cn, formatDate } from './lib/utils';
import { UserRole, QuoteStatus, Quote, User, Notification, PendingReason, QuoteHistoryEvent } from './types';
import { MOCK_QUOTES } from './mockData';
import { LoginView } from './components/LoginView';
import { MainLayout } from './components/MainLayout';
import { StatCard } from './components/StatCard';
import { DashboardModule, ExpandableSection } from './components/DashboardModules';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { firebaseService } from './lib/firebaseService';

const CategorySelector = ({ selected, setSelected, otherValue, setOtherValue }: { selected: string, setSelected: (v: string) => void, otherValue: string, setOtherValue: (v: string) => void }) => {
  return (
    <div className="col-span-2 flex flex-col gap-4">
      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-2">Categoria do Produto</label>
      <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
        {['Dormitório', 'Sala', 'Copa', 'Colchões', 'Outros'].map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelected(cat)}
            className={cn(
              "px-4 py-3 rounded-xl text-xs font-black uppercase transition-all border",
              selected === cat 
                ? "bg-secondary text-slate-950 border-secondary shadow-[0_5px_15px_rgba(234,179,8,0.2)] scale-105" 
                : "bg-slate-800/40 text-slate-400 border-white/5 hover:border-white/10"
            )}
          >
            {cat}
          </button>
        ))}
      </div>
      
      <AnimatePresence>
        {selected === 'Outros' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-2 pt-2">
               <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-2">Especifique o Motivo/Produto</label>
               <input 
                required
                value={otherValue}
                onChange={(e) => setOtherValue(e.target.value)}
                className="bg-slate-950 border border-slate-800 p-4 rounded-2xl focus:border-secondary outline-none transition-all placeholder:text-slate-700" 
                placeholder="Ex: Sofá de Canto sob medida" 
               />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Views ---

const DashboardView = ({ 
  quotes, 
  role, 
  currentUser,
  storeName, 
  onRenameStore, 
  onSelectDetail,
  clickedMetric,
  triggerFeedback
}: { 
  quotes: Quote[], 
  role: UserRole, 
  currentUser: User,
  storeName?: string, 
  onRenameStore: (name: string) => void, 
  onSelectDetail: (type: string, filter: any) => void,
  clickedMetric: string | null,
  triggerFeedback: (id: string, action: () => void) => void
}) => {
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [isEditingStore, setIsEditingStore] = useState(false);
  const [tempStoreName, setTempStoreName] = useState(storeName || '');

  const openValue = quotes.filter(q => q.status === QuoteStatus.OPEN).reduce((acc, q) => acc + q.value, 0);
  const totalValue = quotes.reduce((acc, q) => acc + q.value, 0);
  const closedValue = quotes.filter(q => q.status === QuoteStatus.CLOSED).reduce((acc, q) => acc + q.value, 0);
  const lostValue = quotes.filter(q => q.status === QuoteStatus.LOST).reduce((acc, q) => acc + q.value, 0);
  const conversionRate = quotes.length > 0 ? ((quotes.filter(q => q.status === QuoteStatus.CLOSED).length / quotes.length) * 100).toFixed(1) : "0.0";

  const lostQuotes = quotes.filter(q => q.status === QuoteStatus.LOST);
  const lossReasonsCount = lostQuotes.reduce((acc, q) => {
    const reason = q.pendingReason || PendingReason.OTHER;
    acc[reason] = (acc[reason] || 0) + q.value;
    return acc;
  }, {} as Record<string, number>);

  const totalLostValue = Object.values(lossReasonsCount).reduce((a, b) => a + b, 0);

  const lossReasonsData = [
    { name: 'Preço', value: lossReasonsCount[PendingReason.RESEARCH] || 0, color: '#f43f5e', reason: PendingReason.RESEARCH },
    { name: 'Cartão', value: lossReasonsCount[PendingReason.CREDIT_CARD] || 0, color: '#3b82f6', reason: PendingReason.CREDIT_CARD },
    { name: 'Reforma', value: lossReasonsCount[PendingReason.RENOVATION] || 0, color: '#10b981', reason: PendingReason.RENOVATION },
    { name: 'Pagamento', value: lossReasonsCount[PendingReason.PAYMENT] || 0, color: '#eab308', reason: PendingReason.PAYMENT },
    { name: 'Outros', value: lossReasonsCount[PendingReason.OTHER] || 0, color: '#64748b', reason: PendingReason.OTHER },
  ].map(r => ({
    ...r,
    percent: totalLostValue > 0 ? Math.round((r.value / totalLostValue) * 100) : 0
  }));

  const salesByMonth = [
    { month: 'Jan', value: role === UserRole.SUPERVISOR ? 450000 : 45000, pot: role === UserRole.SUPERVISOR ? 800000 : 80000 },
    { month: 'Fev', value: role === UserRole.SUPERVISOR ? 520000 : 52000, pot: role === UserRole.SUPERVISOR ? 950000 : 95000 },
    { month: 'Mar', value: role === UserRole.SUPERVISOR ? 480000 : 48000, pot: role === UserRole.SUPERVISOR ? 1100000 : 110000 },
    { month: 'Abr', value: role === UserRole.SUPERVISOR ? 610000 : 61000, pot: role === UserRole.SUPERVISOR ? 1300000 : 130000 },
    { month: 'Mai', value: role === UserRole.SUPERVISOR ? 550000 : 55000, pot: role === UserRole.SUPERVISOR ? 1250000 : 125000 },
  ];

  return (
    <div className="flex flex-col gap-8">
      {quotes.length === 0 && currentUser && (
        <div className="bg-slate-900 border border-secondary/20 p-8 rounded-[40px] text-center shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-secondary/5 blur-3xl -z-10" />
          <div className="flex flex-col gap-2">
            <p className="text-secondary font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2">
              <Zap size={14} /> Sincronização em Tempo Real Ativa
            </p>
            <p className="text-white font-black text-2xl tracking-tighter">0 Orçamentos Encontrados</p>
            
            <div className="mt-6 pt-6 border-t border-white/5 flex flex-col gap-4">
               <div className="grid grid-cols-2 gap-4">
                 <div className="text-left bg-slate-950/50 p-3 rounded-2xl border border-white/5">
                   <p className="text-slate-500 text-[8px] font-black uppercase mb-1">Seu ID no Radar:</p>
                   <p className="text-white text-[10px] font-mono truncate">{currentUser.id}</p>
                 </div>
                 <div className="text-left bg-slate-950/50 p-3 rounded-2xl border border-white/5">
                   <p className="text-slate-500 text-[8px] font-black uppercase mb-1">Seu Cargo:</p>
                   <p className="text-white text-[10px] font-mono">{currentUser.role === UserRole.SALES ? 'Vendedor' : currentUser.role}</p>
                 </div>
               </div>

               <div className="bg-slate-950/30 p-6 rounded-2xl border border-white/5 text-left backdrop-blur-sm">
                 <p className="text-secondary text-[10px] font-black uppercase mb-1 tracking-widest flex items-center gap-2">
                   <Zap size={12} className="animate-pulse" /> Sincronização em Tempo Real
                 </p>
                 <p className="text-slate-400 text-xs leading-relaxed font-medium">
                   O sistema está conectado e monitorando novos orçamentos. Cadastre um novo cliente para começar a gerar métricas.
                 </p>
               </div>
            </div>
          </div>
        </div>
      )}
      {/* Supervisor Header Stats */}
      {role === UserRole.SUPERVISOR && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
           <div 
             onClick={() => triggerFeedback('total_net', () => onSelectDetail('Faturamento Consolidado', { status: QuoteStatus.CLOSED }))}
             className="lg:col-span-2 glass-card p-1 rounded-[32px] overflow-hidden bg-gradient-to-r from-emerald-500/20 to-transparent shadow-2xl cursor-pointer hover:scale-[1.01] transition-transform relative"
           >
              <AnimatePresence>
                {clickedMetric === 'total_net' && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.15 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-emerald-500 z-0 pointer-events-none"
                  />
                )}
              </AnimatePresence>
              <div className="bg-slate-950/90 p-8 rounded-[30px] flex items-center justify-between relative z-10">
                 <div className="flex items-center gap-8">
                   <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl flex items-center justify-center text-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                      <TrendingUp size={32} />
                   </div>
                   <div className="flex flex-col">
                     <h4 className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] mb-1">Faturamento da Rede (Mês)</h4>
                     <h3 className="text-4xl font-black text-white italic tracking-tighter">R$ 1.285.000</h3>
                   </div>
                 </div>
                 <div className="flex flex-col items-end">
                    <span className="text-emerald-500 font-black text-xl">+18.5%</span>
                    <span className="text-[10px] text-slate-500 font-black uppercase">vs Mês Anterior</span>
                 </div>
              </div>
           </div>
           <div className="glass-card p-8 rounded-[32px] flex flex-col justify-center bg-slate-900 shadow-2xl border border-white/[0.03]">
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-2">Meta Global</p>
              <div className="flex justify-between items-end mb-2">
                 <span className="text-3xl font-black text-white italic">85%</span>
                 <span className="text-xs font-bold text-slate-400">R$ 1.5M</span>
              </div>
              <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden p-0.5">
                 <motion.div 
                   initial={{ width: 0 }}
                   animate={{ width: '85%' }}
                   className="h-full bg-gradient-to-r from-secondary to-emerald-500 rounded-full shadow-[0_0_15px_rgba(234,179,8,0.3)]"
                 />
              </div>
           </div>
        </div>
      )}

      {/* Termômetro Comercial */}
      {role !== UserRole.SUPERVISOR && (
        <div className="flex flex-col gap-4">
          {role === UserRole.MANAGER && (
            <div className="flex items-center justify-between px-4">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Unidade sob Gestão</span>
                {isEditingStore ? (
                  <div className="flex items-center gap-2 mt-1">
                    <input 
                      autoFocus
                      className="bg-slate-900 border border-secondary/50 text-xl font-black text-white px-3 py-1 rounded-lg outline-none"
                      value={tempStoreName}
                      onChange={(e) => setTempStoreName(e.target.value)}
                      onBlur={() => {
                        onRenameStore(tempStoreName);
                        setIsEditingStore(false);
                      }}
                      onKeyDown={(e) => {
                        if(e.key === 'Enter') {
                          onRenameStore(tempStoreName);
                          setIsEditingStore(false);
                        }
                      }}
                    />
                  </div>
                ) : (
                  <h2 
                    className="text-2xl font-black text-white italic cursor-pointer hover:text-secondary transition-colors flex items-center gap-2"
                    onClick={() => {
                      setTempStoreName(storeName || '');
                      setIsEditingStore(true);
                    }}
                  >
                    {storeName || 'Minha Unidade Sono Show'}
                    <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded uppercase font-bold not-italic">Editar</span>
                  </h2>
                )}
              </div>
              <div className="flex items-center gap-2 text-emerald-500 bg-emerald-500/10 px-4 py-2 rounded-2xl border border-emerald-500/20">
                 <CheckCircle2 size={16} />
                 <span className="text-xs font-black uppercase tracking-widest">Plano Ativo</span>
              </div>
            </div>
          )}

          <motion.div 
            layout
            onClick={() => triggerFeedback('potencial', () => onSelectDetail('Orçamentos em Aberto', { status: QuoteStatus.OPEN }))}
            className="glass-card p-1 rounded-[32px] overflow-hidden bg-gradient-to-r from-secondary/30 to-transparent shadow-2xl cursor-pointer hover:scale-[1.005] transition-all relative"
          >
          <AnimatePresence>
            {clickedMetric === 'potencial' && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.15 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-secondary z-0 pointer-events-none"
              />
            )}
          </AnimatePresence>
          <div className="bg-slate-950/90 p-8 rounded-[30px] flex items-center justify-between relative z-10">
             <div className="flex items-center gap-8">
               <div className="w-16 h-16 bg-secondary/10 border border-secondary/20 rounded-3xl flex items-center justify-center text-secondary shadow-[0_0_20px_rgba(234,179,8,0.2)]">
                  <Zap size={32} />
               </div>
               <div className="flex flex-col">
                 <h4 className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] mb-1">Termômetro Comercial</h4>
                 <h3 className="text-3xl font-black text-white">Potencial: <span className="text-secondary">{formatCurrency(openValue)}</span></h3>
               </div>
             </div>
             <div className="hidden lg:flex flex-col items-end">
               <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-3">Engajamento de Follow-up</p>
               <div className="flex gap-1.5">
                 {[1,2,3,4,5,6,7,8,9,10,11,12].map(i => (
                    <motion.div 
                       key={i} 
                       initial={{ scaleY: 0.5 }}
                       animate={{ scaleY: i <= 8 ? 1 : 0.5 }}
                       className={cn("w-2 h-5 rounded-full transition-all", i <= 8 ? "bg-secondary shadow-[0_0_15px_rgba(234,179,8,0.4)]" : "bg-slate-800")} 
                    />
                 ))}
               </div>
             </div>
          </div>
        </motion.div>
      </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div onClick={() => triggerFeedback('total', () => onSelectDetail('Todos os Orçamentos', {}))} className="cursor-pointer">
          <StatCard isFlash={clickedMetric === 'total'} label={role === UserRole.SUPERVISOR ? "Potencial da Rede" : "Potencial Total"} value={role === UserRole.SUPERVISOR ? "R$ 4.2M" : formatCurrency(totalValue)} trend="+12%" icon={TrendingUp} />
        </div>
        <div onClick={() => triggerFeedback('closed', () => onSelectDetail('Vendas Realizadas', { status: QuoteStatus.CLOSED }))} className="cursor-pointer">
          <StatCard isFlash={clickedMetric === 'closed'} label={role === UserRole.SUPERVISOR ? "Faturamento Consolidado" : "Convertido"} value={role === UserRole.SUPERVISOR ? "R$ 1.2M" : formatCurrency(closedValue)} trend="+5%" icon={CheckCircle2} />
        </div>
        <div onClick={() => triggerFeedback('lost', () => onSelectDetail('Perdas de Negócio', { status: QuoteStatus.LOST }))} className="cursor-pointer">
          <StatCard isFlash={clickedMetric === 'lost'} label={role === UserRole.SUPERVISOR ? "Lojas Ativas" : "Valor Perdido"} value={role === UserRole.SUPERVISOR ? "12 Unid." : formatCurrency(lostValue)} trend={role === UserRole.SUPERVISOR ? "Ok" : "-8%"} icon={role === UserRole.SUPERVISOR ? MapPin : TrendingDown} trendType={role === UserRole.SUPERVISOR ? "up" : "down"} />
        </div>
        <div onClick={() => triggerFeedback('conv', () => onSelectDetail('Relatório de Conversão', {}))} className="cursor-pointer">
          <StatCard isFlash={clickedMetric === 'conv'} label="Conversão Média" value={role === UserRole.SUPERVISOR ? "21.4%" : `${conversionRate}%`} trend="Alvo: 25%" icon={BarChart3} />
        </div>
      </div>

      {/* Modular Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <DashboardModule 
          isFlash={clickedMetric === 'performance_chart'}
          title={role === UserRole.SUPERVISOR ? "Crescimento da Rede" : "Performance Mensal"} 
          subtitle="Histórico consolidado (Clique para detalhes)" 
          className="lg:col-span-2"
          onExpand={() => setExpandedModule(expandedModule === 'performance' ? null : 'performance')}
          isExpanded={expandedModule === 'performance'}
        >
          <div 
             className="h-72 w-full cursor-pointer hover:bg-white/[0.02] rounded-2xl p-2 transition-all relative overflow-hidden"
             onClick={() => triggerFeedback('performance_chart', () => onSelectDetail('Histórico de Performance', {}))}
          >
            <AnimatePresence>
              {clickedMetric === 'performance_chart' && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.15 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-secondary z-0 pointer-events-none"
                />
              )}
            </AnimatePresence>
            <div className="relative z-10 w-full h-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesByMonth}>
                   <defs>
                    <linearGradient id="colorPot" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#eab308" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#eab308" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} opacity={0.3} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }} />
                  <Area type="monotone" dataKey="pot" stroke="#eab308" fill="url(#colorPot)" strokeWidth={4} name="Potencial" />
                  <Area type="monotone" dataKey="value" stroke="#3b82f6" fill="url(#colorVal)" strokeWidth={4} name="Realizado" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </DashboardModule>

        <DashboardModule 
          isFlash={clickedMetric === 'loss_pie' || (clickedMetric?.startsWith('loss_') && clickedMetric !== 'loss_pie')}
          title="Potencial de Perda" 
          subtitle="Principais motivos (Clique para detalhes)"
          onExpand={() => setExpandedModule(expandedModule === 'loss' ? null : 'loss')}
          isExpanded={expandedModule === 'loss'}
        >
          <div className="h-64 w-full flex flex-col items-center justify-center">
             <div className="w-full h-48 cursor-pointer relative overflow-hidden rounded-2xl" onClick={() => triggerFeedback('loss_pie', () => onSelectDetail('Análise de Perdas', { status: QuoteStatus.LOST }))}>
                <AnimatePresence>
                  {clickedMetric === 'loss_pie' && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.15 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-secondary z-0 pointer-events-none"
                    />
                  )}
                </AnimatePresence>
                <div className="relative z-10 w-full h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={lossReasonsData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {lossReasonsData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
             </div>
             <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-4 w-full">
                {lossReasonsData.map(reason => (
                  <button 
                    key={reason.name}
                    onClick={() => triggerFeedback(`loss_${reason.name}`, () => onSelectDetail(`Perdas: ${reason.name}`, { status: QuoteStatus.LOST, pendingReason: reason.reason }))}
                    className="flex items-center gap-2 group hover:bg-white/5 p-1 rounded-lg transition-all relative overflow-hidden"
                  >
                     <AnimatePresence>
                        {clickedMetric === `loss_${reason.name}` && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.2 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-secondary z-0 pointer-events-none"
                          />
                        )}
                     </AnimatePresence>
                     <div className="relative z-10 flex items-center gap-2 w-full">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: reason.color }} />
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter group-hover:text-white transition-colors">{reason.name}</span>
                        <span className="text-[10px] font-black text-slate-400 ml-auto">{reason.percent}%</span>
                     </div>
                  </button>
                ))}
             </div>
          </div>
        </DashboardModule>

        <DashboardModule 
          title="Atividade Equipe" 
          subtitle="Acompanhamento ao vivo"
          onExpand={() => setExpandedModule(expandedModule === 'live' ? null : 'live')}
          isExpanded={expandedModule === 'live'}
        >
          <div className="flex flex-col gap-3 mt-2">
             {[
               { user: 'Ana Paula', action: 'Registrou Orçamento', detail: 'Sofá Cama Box', time: 'Agora', status: 'online' },
               { user: 'Carlos Rodrigues', action: 'Enviou WhatsApp', detail: 'Cliente: João Silva', time: '2 min', status: 'online' },
               { user: 'Gabriel Mendes', action: 'Logoff', detail: '', time: '15 min', status: 'offline' },
               { user: 'Lucas Silva', action: 'Visualizou Orçamento', detail: 'Pendente 24h', time: '1h', status: 'away' },
             ].map((log, i) => (
               <div 
                 key={i} 
                 onClick={() => triggerFeedback(`log_${i}`, () => {})}
                 className="flex gap-4 p-3 bg-slate-950/30 rounded-2xl border border-white/[0.02] relative overflow-hidden group hover:bg-slate-950/50 cursor-pointer"
               >
                  <AnimatePresence>
                    {clickedMetric === `log_${i}` && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.15 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-secondary z-0 pointer-events-none"
                      />
                    )}
                  </AnimatePresence>
                  <div className="relative z-10 flex gap-4 w-full">
                    <div className="flex flex-col items-center gap-1">
                      <div className={cn(
                        "w-2 h-2 rounded-full mt-1.5",
                        log.status === 'online' ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : 
                        log.status === 'away' ? "bg-amber-500" : "bg-slate-700"
                      )} />
                      <div className="w-px h-full bg-slate-800" />
                    </div>
                    <div className="flex flex-col gap-1 pr-10">
                       <span className="text-[10px] font-black text-white">{log.user}</span>
                       <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{log.action}</span>
                       {log.detail && <span className="text-[9px] text-secondary font-black italic">{log.detail}</span>}
                    </div>
                    <span className="absolute top-0 right-0 text-[8px] font-black text-slate-600 uppercase">{log.time}</span>
                  </div>
               </div>
             ))}
             <button onClick={() => triggerFeedback('full_log', () => {})} className="w-full py-3 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] hover:text-white transition-all relative overflow-hidden rounded-xl">
               <AnimatePresence>
                 {clickedMetric === 'full_log' && (
                   <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.2 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-secondary/20 z-0 pointer-events-none"
                   />
                 )}
               </AnimatePresence>
               <span className="relative z-10">Ver Histórico Completo</span>
             </button>
          </div>
        </DashboardModule>


        {role === UserRole.SALES && (
          <DashboardModule 
            title="Ranking da Unidade" 
            subtitle="Competição Saudável"
            onExpand={() => setExpandedModule(expandedModule === 'ranking' ? null : 'ranking')}
            isExpanded={expandedModule === 'ranking'}
          >
            <div className="flex flex-col gap-3 mt-2">
               {[
                 { name: 'Ana Paula', points: 1250, pos: 1, me: false },
                 { name: 'Carlos Rodrigues', points: 980, pos: 2, me: false },
                 { name: 'VOCÊ', points: 850, pos: 3, me: true },
                 { name: 'Lucas Silva', points: 420, pos: 4, me: false },
               ].map((rank, i) => (
                 <div 
                  key={rank.name} 
                  onClick={() => triggerFeedback(`rank_${i}`, () => {})}
                  className={cn(
                   "flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer relative overflow-hidden",
                   rank.me ? "bg-secondary/10 border-secondary shadow-[0_0_15px_rgba(234,179,8,0.1)]" : "bg-slate-950/30 border-white/[0.02]"
                 )}>
                    <AnimatePresence>
                      {clickedMetric === `rank_${i}` && (
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 0.15 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-secondary z-0 pointer-events-none"
                        />
                      )}
                    </AnimatePresence>
                    <div className="relative z-10 flex items-center justify-between w-full">
                      <div className="flex items-center gap-3">
                         <span className={cn(
                           "w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black",
                           rank.pos === 1 ? "bg-secondary text-slate-950" : "bg-slate-800 text-slate-400"
                         )}>{rank.pos}º</span>
                         <span className={cn("text-xs font-bold", rank.me ? "text-secondary" : "text-white")}>{rank.name}</span>
                      </div>
                      <div className="flex flex-col items-end">
                         <span className="text-[10px] font-black text-emerald-500">{rank.points} pts</span>
                         <div className="w-12 h-0.5 bg-slate-800 rounded-full mt-1">
                            <div className="h-full bg-emerald-500" style={{ width: `${(rank.points / 1250) * 100}%` }} />
                         </div>
                      </div>
                    </div>
                 </div>
               ))}
               <p className="text-[8px] text-slate-500 font-bold uppercase text-center mt-2 italic">A cada orçamento enviado você ganha 10 pts!</p>
            </div>
          </DashboardModule>
        )}
      </div>

      {/* Accordion Panels */}
      {(role === UserRole.MANAGER || role === UserRole.SUPERVISOR) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <ExpandableSection title="Alertas do Dia" defaultOpen={true}>
              <div className="flex flex-col gap-3 mt-4">
                {[
                  { title: 'Rio Sul', desc: 'Faltam 5% para a meta diária', time: '12:30', type: 'info' },
                  { title: 'Barra Shopping', desc: '3 orçamentos sem retorno > 48h', time: '10:15', type: 'warning' },
                  { title: 'Norte Shopping', desc: 'Gerente offline por 3h', time: 'Agora', type: 'danger' },
                ].map((alert, i) => (
                  <div key={i} className="bg-slate-800/20 border border-white/[0.03] p-4 rounded-3xl flex justify-between items-center group transition-all hover:bg-slate-800/40">
                    <div className="flex items-center gap-4">
                       <div className={cn(
                         "w-10 h-10 rounded-2xl flex items-center justify-center",
                         alert.type === 'danger' ? "bg-rose-500/10 text-rose-500" : 
                         alert.type === 'warning' ? "bg-amber-500/10 text-amber-500" : "bg-blue-500/10 text-blue-500"
                       )}>
                          <AlertCircle size={20} />
                       </div>
                       <div className="flex flex-col">
                          <span className="font-bold text-white group-hover:text-secondary transition-colors">{alert.title}</span>
                          <span className="text-[10px] text-slate-500 font-medium uppercase">{alert.desc}</span>
                       </div>
                    </div>
                    <span className="text-[10px] font-black text-slate-600">{alert.time}</span>
                  </div>
                ))}
              </div>
           </ExpandableSection>

           <ExpandableSection title={role === UserRole.SUPERVISOR ? "Gerentes Destaque" : "Performance do Time"} defaultOpen={true}>
              <div className="flex flex-col gap-3 mt-4">
                 {role === UserRole.SUPERVISOR ? (
                   <>
                     {[
                        { name: 'Ricardo Dias', store: 'Rio Sul', performance: 98 },
                        { name: 'Juliana Vaz', store: 'Barra Shopping', performance: 92 },
                        { name: 'Marcos Braz', store: 'Norte Shopping', performance: 85 },
                      ].map((manager, i) => (
                        <div key={manager.name} className="flex justify-between items-center p-4 bg-slate-800/20 rounded-3xl border border-white/[0.02]">
                           <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-secondary font-bold border border-secondary/20">{manager.name.charAt(0)}</div>
                              <div className="flex flex-col">
                                <span className="font-bold text-white text-sm">{manager.name}</span>
                                <span className="text-[10px] text-slate-500 font-bold uppercase">{manager.store}</span>
                              </div>
                           </div>
                           <div className="flex flex-col items-end">
                              <span className="text-sm font-black text-emerald-500">{manager.performance}%</span>
                              <span className="text-[8px] text-slate-600 uppercase font-bold tracking-tighter">Performance</span>
                           </div>
                        </div>
                      ))}
                   </>
                 ) : (
                   <>
                     {[
                        { name: 'Carlos Rodrigues', store: 'Rio Sul', sales: 45000 },
                        { name: 'Ana Paula', store: 'Rio Sul', sales: 38000 },
                     ].map(seller => (
                       <div key={seller.name} className="flex justify-between items-center p-4 bg-slate-800/30 rounded-2xl">
                          <div className="flex flex-col">
                            <span className="font-bold text-white text-sm">{seller.name}</span>
                            <span className="text-[10px] text-slate-500 font-bold uppercase">{seller.store}</span>
                          </div>
                          <span className="text-sm font-black text-emerald-500">{formatCurrency(seller.sales)}</span>
                       </div>
                     ))}
                   </>
                 )}
              </div>
           </ExpandableSection>
        </div>
      )}
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'quotes' | 'settings' | 'register' | 'team' | 'stores'>('dashboard');
  const [detailFilter, setDetailFilter] = useState<{ title: string, filter: any } | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [currentStore, setCurrentStore] = useState<any>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const inviteLinkRef = useRef<HTMLInputElement>(null);

  // Auth Observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const profile = await firebaseService.getUserProfile(firebaseUser.uid);
          if (profile) {
            setCurrentUser(profile);
          } else {
            // User exists in Auth but not in Firestore yet
            // This can happen on first login if createUserProfile hasn't finished
            setCurrentUser(null);
          }
        } else {
          setCurrentUser(null);
        }
      } catch (error) {
        console.error("Error in auth observer:", error);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  // Handle join link from URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const joinCode = urlParams.get('join');
    if (joinCode && currentUser) {
      // If user already in SOME store
      if (currentUser.storeId) {
        // If it's a DIFFERENT store, inform them they need to leave the current one first
        // But if it's the SAME store, just clean the URL
        firebaseService.getStoreByJoinCode(joinCode).then(targetStore => {
          if (targetStore && targetStore.id === currentUser.storeId) {
             window.history.replaceState({}, document.title, window.location.pathname);
          } else if (targetStore) {
             setJoinError(`Você já está vinculado à unidade "${currentUser.storeName}". Para entrar em "${targetStore.name}", você deve sair da atual primeiro nas configurações.`);
             // Auto-remove error after 5s
             setTimeout(() => setJoinError(null), 8000);
          }
        }).catch(console.error);
        return;
      }

      const performJoin = async () => {
        try {
          setIsJoining(true);
          const store = await firebaseService.joinStore(joinCode, currentUser);
          setCurrentUser({ ...currentUser, storeId: store.id, storeName: store.name });
          // Clean URL without refresh
          window.history.replaceState({}, document.title, window.location.pathname);
          // Feedback
          alert(`Bem-vindo à equipe: ${store.name}!`);
        } catch (e: any) {
          setJoinError(e.message);
          setTimeout(() => setJoinError(null), 6000);
        } finally {
          setIsJoining(false);
        }
      };
      performJoin();
    }
  }, [currentUser]);

  // Quotes Subscription
  useEffect(() => {
    if (currentUser) {
      const unsubscribe = firebaseService.subscribeToQuotes(currentUser, (updatedQuotes) => {
        setQuotes(updatedQuotes);
      });
      return () => unsubscribe();
    } else {
      setQuotes([]);
    }
  }, [currentUser]);

  // Team & Store Subscription
  useEffect(() => {
    if (currentUser?.storeId) {
      const unsubscribeTeam = firebaseService.subscribeToTeam(currentUser.storeId, (members) => {
        setTeamMembers(members);
      });
      
      const unsubscribeStore = firebaseService.subscribeToStore(currentUser.storeId, (store) => {
        setCurrentStore(store);
      });

      return () => {
        unsubscribeTeam();
        unsubscribeStore();
      };
    } else {
      setTeamMembers([]);
      setCurrentStore(null);
    }
  }, [currentUser?.storeId]);

  const handleLogout = async () => {
    await signOut(auth);
    setCurrentUser(null);
  };


  const [stores, setStores] = useState([
    { id: '1', name: 'Rio Sul', manager: 'Ricardo Dias', managerId: 'm1', total: 420000, status: 'Bateu Meta' },
    { id: '2', name: 'Barra Shopping', manager: 'Juliana Vaz', managerId: 'm2', total: 385000, status: 'Em progresso' },
    { id: '3', name: 'Norte Shopping', manager: 'Marcos Braz', managerId: 'm3', total: 290000, status: 'Abaixo Meta' },
  ]);

  // Subscriptions (Real-time) handled above

  // Visual feedback helper
  const [clickedMetric, setClickedMetric] = useState<string | null>(null);
  const triggerFeedback = (id: string, action: () => void) => {
    setClickedMetric(id);
    setTimeout(() => {
      setClickedMetric(null);
      action();
    }, 400);
  };

  const navigateWithFeedback = (tab: any, filter: any = null) => {
    setDetailFilter(filter);
    setActiveTab(tab);
  };

  // Filtered quotes logic
  const filteredQuotes = quotes
    .filter(q => {
      if (!currentUser) return false;
      return currentUser.role === UserRole.MANAGER || q.salespersonId === currentUser.id;
    })
    .filter(q => {
      if (!detailFilter || !detailFilter.filter) return true;
      const f = detailFilter.filter;
      if (f.status && q.status !== f.status) return false;
      if (f.pendingReason && q.pendingReason !== f.pendingReason) return false;
      return true;
    });


  const handleStatusUpdate = async (quoteId: string, newStatus: QuoteStatus, reason?: PendingReason) => {
    const quote = quotes.find(q => q.id === quoteId);
    if (!quote) return;

    const statusEvent: QuoteHistoryEvent = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'status_change',
      description: `Status alterado para ${newStatus}${reason ? ` (Motivo: ${reason})` : ''}`,
      user: currentUser?.name || 'Sistema',
      timestamp: new Date().toISOString()
    };

    const updatedQuote: Quote = {
      ...quote,
      status: newStatus,
      pendingReason: reason || quote.pendingReason,
      history: [statusEvent, ...(quote.history || [])],
      updatedAt: new Date().toISOString()
    };

    await firebaseService.saveQuote(updatedQuote);
    setSelectedQuote(null);
  };

  const handleTransfer = async (quoteId: string, newSalespersonId: string, newSalespersonName: string) => {
    const quote = quotes.find(q => q.id === quoteId);
    if (!quote) return;

    const transferEvent: QuoteHistoryEvent = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'transfer',
      description: `Orçamento transferido para ${newSalespersonName}`,
      user: currentUser?.name || 'Sistema',
      timestamp: new Date().toISOString(),
      metadata: { from: quote.salespersonName, to: newSalespersonName }
    };

    const updatedQuote: Quote = {
      ...quote,
      salespersonId: newSalespersonId,
      salespersonName: newSalespersonName,
      history: [transferEvent, ...(quote.history || [])],
      updatedAt: new Date().toISOString()
    };

    await firebaseService.saveQuote(updatedQuote);
    setSelectedQuote(null);
  };

  const [registerForm, setRegisterForm] = useState({
    clientName: '',
    clientPhone: '',
    product: '',
    value: '',
    category: 'Dormitório',
    otherCategory: '',
    validity: '2 dias',
    returnDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    pendingReason: PendingReason.RESEARCH,
    otherReason: ''
  });

  const [showWhatsAppModal, setShowWhatsAppModal] = useState<{ link: string, client: string } | null>(null);

  if (!authReady) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
           <div className="w-12 h-12 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest animate-pulse">Sincronizando Radar...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginView onLogin={setCurrentUser} />;
  }

  // Generate notifications from open quotes
  const notifications: Notification[] = quotes
    .filter(q => q.status === QuoteStatus.OPEN)
    .filter(q => {
      if (!q.followUpDate) return false;
      const today = new Date().toISOString().split('T')[0];
      return q.followUpDate <= today;
    })
    .sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    })
    .map(q => {
      const isPastDue = q.followUpDate < new Date().toISOString().split('T')[0];
      // Return Message (Follow-up) template
      const followUpMessage = 
`-------------------------------
     *RETORNO SONO SHOW*
-------------------------------
Olá *${q.clientName}*, tudo bem?

Passando para saber se conseguiu avaliar o orçamento do(a) *${q.product}* que fizemos no dia ${formatDate(q.createdAt)}.🛋️⭐

Alguma dúvida que eu possa ajudar? O senhor(a) pretende voltar hoje para finalizarmos?

Estarei te aguardando! ✨🤝
-------------------------------`;

      return {
        id: q.id,
        title: isPastDue ? `ATRASADO: ${q.clientName}` : `Retorno: ${q.clientName}`,
        description: isPastDue ? `Follow-up vencido em ${formatDate(q.followUpDate)}` : `Retorno marcado para hoje.`,
        timestamp: isPastDue ? 'VENCIDO' : 'HOJE',
        type: isPastDue ? 'danger' : 'warning',
        link: getWhatsAppLink(q.clientPhone, followUpMessage)
      };
    });

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    setIsJoining(true); // Reusing isJoining state for overall loading feedback
    try {
      // Immediate Budget Message template (Coupon style)
      const storeHeader = currentUser.storeName || 'Sono Show Móveis';
      const dateNow = new Date().toLocaleDateString('pt-BR');
      const timeNow = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const numericValue = Number(registerForm.value.replace(/\D/g, '')) / 100 || 0;
      const formattedVal = formatCurrency(numericValue);

      const budgetMessage = 
`-------------------------------
      *SONO SHOW MÓVEIS*
   Unidade: ${storeHeader}
-------------------------------
      *ORÇAMENTO*
-------------------------------
🤝 *CLIENTE:* ${registerForm.clientName}
🛋️ *PRODUTO:* ${registerForm.product}
💰 *VALOR:* ${formattedVal}
-------------------------------
👤 *VENDEDOR:* ${currentUser.name}
📅 *DATA:* ${dateNow} às ${timeNow}
⏳ *VALIDADE:* ${registerForm.validity}
-------------------------------
Obrigado pela preferência! ✨
Qualquer dúvida me chame aqui.`;

      const waLink = getWhatsAppLink(registerForm.clientPhone, budgetMessage);
      
      // Create new quote object
      const newQuote: Quote = {
        id: Math.random().toString(36).substr(2, 9),
        clientId: 'C' + Math.random().toString(36).substr(2, 5),
        clientName: registerForm.clientName,
        clientPhone: registerForm.clientPhone,
        product: registerForm.product,
        category: registerForm.category,
        value: numericValue,
        validityDate: registerForm.validity,
        followUpDate: registerForm.returnDate,
        status: QuoteStatus.OPEN,
        salespersonId: currentUser.id,
        salespersonName: currentUser.name,
        storeId: currentUser.storeId || 'S001',
        originalStoreId: currentUser.storeId || 'S001',
        history: [
          {
            id: Math.random().toString(36).substr(2, 9),
            type: 'creation',
            description: `Orçamento criado na unidade ${currentUser.storeName || 'Sono Show'}`,
            user: currentUser.name,
            timestamp: new Date().toISOString()
          }
        ],
        pendingReason: registerForm.pendingReason as any,
      };

      await firebaseService.saveQuote(newQuote);
      
      // Feedback visual de sucesso
      console.log("Budget saved successfully and synced with Firebase");
      
      setShowWhatsAppModal({ link: waLink, client: registerForm.clientName });
      
      // Reset form
      setRegisterForm({
        clientName: '',
        clientPhone: '',
        product: '',
        value: '',
        category: 'Dormitório',
        otherCategory: '',
        validity: '2 dias',
        returnDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
        pendingReason: PendingReason.RESEARCH,
        otherReason: ''
      });
    } catch (error) {
      console.error("Submit failed", error);
      alert("Falha ao salvar orçamento. Verifique se você está conectado à internet e tente novamente.");
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <MainLayout 
      currentUser={currentUser}
      activeTab={activeTab}
      onTabChange={(tab) => navigateWithFeedback(tab, null)}
      onLogout={handleLogout}
      onUserUpdate={(user) => {
        setCurrentUser(user);
        firebaseService.createUserProfile(user);
      }}
      notifications={notifications}
      isNavigating={isNavigating}
    >
      <AnimatePresence>
        {showWhatsAppModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => { setShowWhatsAppModal(null); setActiveTab('dashboard'); }}
               className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md glass-card p-8 rounded-[40px] border border-secondary/20 shadow-[0_20px_60px_rgba(0,0,0,0.5)] flex flex-col items-center text-center gap-6"
            >
               <div className="w-20 h-20 bg-emerald-500 rounded-[30px] flex items-center justify-center text-slate-950 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                  <CheckCircle2 size={40} />
               </div>
               <div className="flex flex-col gap-2">
                 <h3 className="text-2xl font-black text-white italic">SUCESSO!</h3>
                 <p className="text-slate-400 text-sm">O orçamento de <span className="text-white font-bold">{showWhatsAppModal.client}</span> foi registrado.</p>
               </div>
               <div className="w-full h-px bg-white/5 my-2" />
               <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Enviar agora via WhatsApp?</p>
               <a 
                href={showWhatsAppModal.link} 
                target="_blank" 
                rel="noreferrer"
                onClick={() => { setShowWhatsAppModal(null); setActiveTab('dashboard'); }}
                className="w-full btn-primary bg-[#25D366] hover:bg-[#128C7E] text-white border-none py-5 rounded-2xl flex items-center justify-center gap-3 shadow-[0_10px_30px_rgba(37,211,102,0.2)]"
               >
                  <MessageCircle size={24} fill="white" />
                  <span className="font-black text-lg">ENVIAR ORÇAMENTO</span>
               </a>
               <button 
                onClick={() => { setShowWhatsAppModal(null); setActiveTab('dashboard'); }}
                className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] hover:text-white transition-colors"
               >
                 Apenas Voltar ao Início
               </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedQuote && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setSelectedQuote(null)}
               className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 40 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 40 }}
              className="relative w-full max-w-4xl bg-[#0c111d] border border-white/10 rounded-[48px] shadow-[0_40px_120px_rgba(0,0,0,0.9)] flex flex-col md:flex-row overflow-hidden max-h-[90vh]"
            >
               {/* Left Side: Business Intel */}
               <div className="md:w-[45%] bg-[#05070a] p-10 flex flex-col gap-8 border-r border-white/5 overflow-y-auto">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-3 h-3 rounded-full animate-pulse",
                        selectedQuote.status === QuoteStatus.OPEN ? "bg-secondary" : 
                        selectedQuote.status === QuoteStatus.CLOSED ? "bg-emerald-500" : "bg-rose-500"
                      )} />
                      <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">Negociação | {selectedQuote.status}</span>
                    </div>
                    <h3 className="text-4xl font-black text-white italic tracking-tighter leading-tight">{selectedQuote.clientName}</h3>
                    <div className="flex items-center gap-2 text-slate-400 font-bold bg-white/5 w-fit px-3 py-1.5 rounded-full border border-white/5">
                      <Smartphone size={14} className="text-secondary" />
                      <span className="text-xs">{selectedQuote.clientPhone}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="p-6 rounded-[32px] bg-gradient-to-br from-slate-900 to-transparent border border-white/5">
                      <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-2">Produto Interesse</p>
                      <p className="text-lg text-white font-bold tracking-tight">{selectedQuote.product}</p>
                    </div>
                    <div className="p-6 rounded-[32px] bg-secondary/5 border border-secondary/10">
                      <p className="text-[9px] text-secondary font-black uppercase tracking-widest mb-2">Valor da Proposta</p>
                      <p className="text-4xl text-secondary font-black italic tracking-tighter">{formatCurrency(selectedQuote.value)}</p>
                    </div>
                  </div>

                  <div className="mt-auto space-y-3 pt-6">
                    {selectedQuote.status === QuoteStatus.OPEN ? (
                      <>
                        <a 
                          href={getWhatsAppLink(selectedQuote.clientPhone, 
`-------------------------------
     *RETORNO SONO SHOW*
-------------------------------
Olá *${selectedQuote.clientName}*, tudo bem?

Passando para saber se conseguiu avaliar o orçamento do(a) *${selectedQuote.product}* que fizemos no dia ${formatDate(selectedQuote.createdAt)}.🛋️⭐

Alguma dúvida que eu possa ajudar? O senhor(a) pretende voltar hoje para finalizarmos?

Estarei te aguardando! ✨🤝
-------------------------------`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full py-5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-[24px] flex items-center justify-center gap-3 font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-emerald-500/20 group"
                        >
                          <MessageCircle size={20} className="group-hover:scale-110 transition-transform" />
                          Enviar Retorno WhatsApp
                        </a>

                        <div className="grid grid-cols-2 gap-3">
                          <button 
                            onClick={() => handleStatusUpdate(selectedQuote.id, QuoteStatus.CLOSED)}
                            className="py-4 bg-white/5 hover:bg-emerald-500 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl border border-white/10 transition-all"
                          >
                            Fechar Venda
                          </button>
                          <select 
                            className="py-4 bg-white/5 hover:bg-rose-500 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl border border-white/10 transition-all outline-none text-center appearance-none cursor-pointer"
                            value=""
                            onChange={(e) => e.target.value && handleStatusUpdate(selectedQuote.id, QuoteStatus.LOST, e.target.value as PendingReason)}
                          >
                            <option value="" className="bg-[#0c111d]">Perdida?</option>
                            <option value={PendingReason.RESEARCH} className="bg-[#0c111d]">Preço</option>
                            <option value={PendingReason.CREDIT_CARD} className="bg-[#0c111d]">Cartão</option>
                            <option value={PendingReason.RENOVATION} className="bg-[#0c111d]">Obra</option>
                            <option value={PendingReason.OTHER} className="bg-[#0c111d]">Outros</option>
                          </select>
                        </div>
                      </>
                    ) : (
                      <div className="py-6 bg-white/5 rounded-[24px] border border-white/10 text-center">
                        <p className="text-[10px] text-slate-500 font-black uppercase mb-1">Status Final</p>
                        <p className={cn(
                          "text-2xl font-black uppercase italic tracking-tighter",
                          selectedQuote.status === QuoteStatus.CLOSED ? "text-emerald-500" : "text-rose-500"
                        )}>{selectedQuote.status}</p>
                      </div>
                    )}
                    
                    {(currentUser.role === UserRole.MANAGER || currentUser.role === UserRole.SUPERVISOR) && (
                      <div className="pt-4 border-t border-white/5 flex flex-col gap-2">
                        <div className="flex items-center gap-2 mb-1">
                          <Zap size={12} className="text-secondary" />
                          <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Painel de Gestão Direta</p>
                        </div>
                        <select 
                          className="bg-[#1a1f2e] border border-secondary/20 p-4 rounded-2xl text-[10px] text-secondary font-black outline-none w-full"
                          value=""
                          onChange={(e) => {
                            const [id, name] = e.target.value.split('|');
                            if(confirm(`Transferir cliente para ${name}?`)) handleTransfer(selectedQuote.id, id, name);
                          }}
                        >
                          <option value="">Transferir para Consultor...</option>
                          <option value="v1|Carlos Rodrigues">Carlos Rodrigues</option>
                          <option value="v2|Ana Paula">Ana Paula</option>
                          <option value="v3|Lucas Silva">Lucas Silva</option>
                        </select>
                      </div>
                    )}
                  </div>
               </div>

               {/* Right Side: Log & Activity */}
               <div className="flex-1 p-10 flex flex-col gap-8 overflow-y-auto bg-[#0c111d]">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <h4 className="text-sm font-black text-white uppercase tracking-[0.2em] flex items-center gap-3">
                        Auditoria de Venda
                      </h4>
                      <span className="text-[10px] text-slate-500 font-bold">Registro de todas as interações</span>
                    </div>
                    <button onClick={() => setSelectedQuote(null)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white transition-all hover:bg-white/10">
                      <X size={20}/>
                    </button>
                  </div>

                  <div className="space-y-8 relative pb-10">
                     <div className="absolute left-[7px] top-2 bottom-2 w-px bg-white/5" />
                     
                     {(selectedQuote.history || []).map((event, i) => (
                       <div key={event.id} className="relative pl-8">
                          <div className={cn(
                            "absolute left-0 top-1 w-4 h-4 rounded-full border-4 border-[#0c111d] z-10",
                            i === 0 ? "bg-secondary shadow-[0_0_15px_rgba(234,179,8,0.3)]" : "bg-slate-800"
                          )} />
                          <div className="flex flex-col gap-1">
                             <div className="flex justify-between items-start">
                               <span className={cn(
                                 "text-xs font-black uppercase tracking-tight",
                                 i === 0 ? "text-white" : "text-slate-400"
                               )}>{event.description}</span>
                               <span className="text-[9px] text-slate-600 font-black tabular-nums">
                                 {new Date(event.timestamp).toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                               </span>
                             </div>
                             <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full bg-secondary/10 flex items-center justify-center">
                                  <UserIcon size={10} className="text-secondary" />
                                </div>
                                <span className="text-[10px] text-slate-500 font-bold">{event.user}</span>
                             </div>
                          </div>
                       </div>
                     ))}
                     
                     {(!selectedQuote.history || selectedQuote.history.length === 0) && (
                       <div className="relative pl-8">
                          <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-slate-800 border-4 border-[#0c111d] z-10" />
                          <div className="flex flex-col gap-1">
                             <span className="text-xs font-black text-slate-500 uppercase tracking-tight">Registro Inicial Sincronizado</span>
                             <span className="text-[9px] text-slate-600 font-black uppercase">{formatDate(selectedQuote.createdAt)}</span>
                          </div>
                       </div>
                     )}
                  </div>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {activeTab === 'dashboard' && (
          <motion.div 
            key="dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <DashboardView 
              quotes={quotes.filter(q => currentUser.role === UserRole.MANAGER || q.salespersonId === currentUser.id)} 
              role={currentUser.role} 
              currentUser={currentUser}
              storeName={currentUser.storeName}
              onRenameStore={(newName) => setCurrentUser({...currentUser, storeName: newName})}
              onSelectDetail={(title, filter) => navigateWithFeedback('quotes', { title, filter })}
              clickedMetric={clickedMetric}
              triggerFeedback={triggerFeedback}
            />
          </motion.div>
        )}

        {activeTab === 'register' && (
           <motion.div 
            key="register"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="max-w-2xl mx-auto glass-card rounded-[40px] p-6 md:p-10 flex flex-col gap-8 shadow-3xl bg-slate-900/40 backdrop-blur-2xl border border-white/[0.05]"
           >
              <div className="flex flex-col gap-3">
                <h3 className="text-3xl font-black text-white italic tracking-tighter">Novo Orçamento</h3>
                <p className="text-slate-400 text-sm font-medium">Capture informações estratégicas para conversão.</p>
              </div>
 
              <form 
                className="grid grid-cols-2 gap-4 md:gap-8" 
                onSubmit={handleRegisterSubmit}
              >
                <div className="col-span-2 flex flex-col gap-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-2">Nome do Cliente</label>
                   <input 
                    required 
                    value={registerForm.clientName}
                    onChange={(e) => setRegisterForm({...registerForm, clientName: e.target.value})}
                    className="bg-slate-950 border border-slate-800 p-4 rounded-2xl focus:border-secondary outline-none transition-all placeholder:text-slate-800 font-bold" 
                    placeholder="Ex: João Silva" 
                   />
                </div>
                <div className="flex flex-col gap-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-2">WhatsApp</label>
                   <input 
                    required 
                    value={registerForm.clientPhone}
                    onChange={(e) => setRegisterForm({...registerForm, clientPhone: e.target.value})}
                    className="bg-slate-950 border border-slate-800 p-4 rounded-2xl focus:border-secondary outline-none transition-all placeholder:text-slate-800 font-bold" 
                    placeholder="21999999999" 
                   />
                </div>
                <div className="flex flex-col gap-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-2">Produto de Interesse</label>
                   <input 
                    required 
                    value={registerForm.product}
                    onChange={(e) => setRegisterForm({...registerForm, product: e.target.value})}
                    className="bg-slate-950 border border-slate-800 p-4 rounded-2xl focus:border-secondary outline-none transition-all placeholder:text-slate-800 font-bold" 
                    placeholder="Ex: Sofá retrátil" 
                   />
                </div>
                <div className="flex flex-col gap-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-2">Valor Estimado</label>
                   <input 
                    required 
                    value={registerForm.value}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      const formatted = formatCurrency(Number(val) / 100);
                      setRegisterForm({...registerForm, value: formatted});
                    }}
                    className="bg-slate-950 border border-slate-800 p-4 rounded-2xl focus:border-secondary outline-none transition-all text-secondary font-black" 
                    placeholder="R$ 0,00" 
                   />
                </div>
                
                <div className="flex flex-col gap-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-2">Validade orçamento</label>
                   <select 
                    value={registerForm.validity}
                    onChange={(e) => setRegisterForm({...registerForm, validity: e.target.value})}
                    className="bg-slate-950 border border-slate-800 p-4 rounded-2xl focus:border-secondary outline-none transition-all font-bold text-white"
                   >
                     <option value="Hoje apenas">Hoje apenas</option>
                     <option value="2 dias úteis">2 dias úteis</option>
                     <option value="7 dias">7 dias</option>
                     <option value="15 dias">15 dias</option>
                   </select>
                </div>

                <div className="col-span-2">
                  <CategorySelector 
                    selected={registerForm.category}
                    setSelected={(v) => setRegisterForm({...registerForm, category: v})}
                    otherValue={registerForm.otherCategory}
                    setOtherValue={(v) => setRegisterForm({...registerForm, otherCategory: v})}
                  />
                </div>

                <div className="flex flex-col gap-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-2 text-rose-400">Pendente por:</label>
                   <select 
                    value={registerForm.pendingReason}
                    onChange={(e) => setRegisterForm({...registerForm, pendingReason: e.target.value as PendingReason})}
                    className="bg-slate-950 border border-slate-800 p-4 rounded-2xl focus:border-secondary outline-none transition-all font-bold text-white"
                   >
                     <option value={PendingReason.RESEARCH}>Pesquisando ainda</option>
                     <option value={PendingReason.CREDIT_CARD}>Limite Cartão</option>
                     <option value={PendingReason.PAYMENT}>Aguardando Pagamento</option>
                     <option value={PendingReason.RENOVATION}>Obra/Reforma</option>
                     <option value={PendingReason.OTHER}>Outros</option>
                   </select>
                </div>

                <div className="flex flex-col gap-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-2">Data para Retorno</label>
                   <input 
                    type="date"
                    required 
                    value={registerForm.returnDate}
                    onChange={(e) => setRegisterForm({...registerForm, returnDate: e.target.value})}
                    className="bg-slate-950 border border-slate-800 p-4 rounded-2xl focus:border-secondary outline-none transition-all font-bold text-white [color-scheme:dark]" 
                   />
                </div>

                <div className="col-span-2 pt-6">
                    <button 
                      type="submit" 
                      disabled={isJoining}
                      className="w-full btn-primary py-5 text-xl font-black rounded-2xl shadow-[0_10px_40px_rgba(234,179,8,0.3)] disabled:opacity-50"
                    >
                       {isJoining ? 'SALVANDO...' : 'REGISTRAR E ENVIAR WHATSAPP'}
                    </button>
                 </div>
               </form>
            </motion.div>
         )}

         {activeTab === 'quotes' && (
          <motion.div 
            key="quotes"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col gap-10"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
               <div className="flex flex-col gap-2">
                 <h2 className="text-4xl font-black text-white italic tracking-tighter leading-none">
                    {detailFilter ? detailFilter.title : (currentUser.role === UserRole.MANAGER ? 'Fluxo de Vendas' : 'Minhas Vendas')}
                 </h2>
                 <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                   <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em]">
                      {detailFilter ? 'Análise específica por filtros ativos' : (currentUser.role === UserRole.MANAGER ? 'Controle estratégico local em tempo real' : 'Acompanhamento de tickets e conversão')}
                   </p>
                 </div>
               </div>
               
               <div className="flex gap-3 w-full md:w-auto">
                 {detailFilter && (
                   <button 
                    onClick={() => setDetailFilter(null)}
                    className="h-14 px-6 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20 text-xs font-black uppercase flex items-center gap-2 hover:bg-rose-500/20 transition-all border-dashed"
                   >
                     <X size={18} />
                     Resetar Filtro
                   </button>
                 )}
                 <div className="relative flex-1 md:w-80">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                    <input className="w-full h-14 bg-[#0c111d] border border-white/5 rounded-2xl pl-14 pr-6 text-sm text-white focus:border-secondary outline-none transition-all placeholder:text-slate-700" placeholder="Pesquisar cliente ou item..." />
                 </div>
                 <button 
                  onClick={() => triggerFeedback('new_quote', () => navigateWithFeedback('register'))} 
                  className="h-14 w-14 bg-secondary text-slate-950 rounded-2xl flex items-center justify-center shadow-xl shadow-secondary/10 hover:scale-105 transition-all flex-shrink-0"
                 >
                    <Plus size={28} />
                 </button>
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-10">
              {filteredQuotes.map((q, idx) => (
                <motion.div 
                  key={q.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  onClick={() => triggerFeedback(`quote_${q.id}`, () => setSelectedQuote(q))}
                  className="group relative bg-[#0c111d] border border-white/5 rounded-[44px] p-10 hover:border-secondary/30 transition-all cursor-pointer overflow-hidden shadow-2xl hover:shadow-secondary/5"
                >
                   <div className="flex justify-between items-start mb-8">
                      <div className={cn(
                        "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border",
                        q.status === QuoteStatus.OPEN ? "bg-secondary/10 text-secondary border-secondary/20" :
                        q.status === QuoteStatus.CLOSED ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                        "bg-rose-500/10 text-rose-500 border-rose-500/20"
                      )}>
                        {q.status}
                      </div>
                      <div className="flex flex-col items-end">
                         <span className="text-[10px] font-black text-slate-600 tabular-nums">{formatDate(q.createdAt)}</span>
                         <span className="text-[9px] text-slate-700 font-bold uppercase">{q.salespersonName}</span>
                      </div>
                   </div>

                   <div className="flex flex-col gap-1 mb-8">
                      <h3 className="text-3xl font-black text-white italic tracking-tighter truncate group-hover:text-secondary transition-colors underline decoration-secondary/0 group-hover:decoration-secondary decoration-2 underline-offset-4">{q.clientName}</h3>
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{q.product}</p>
                   </div>

                   <div className="flex items-end justify-between pt-8 border-t border-white/5">
                      <div className="flex flex-col">
                         <span className="text-[9px] text-slate-600 font-black uppercase mb-1">Total Negociado</span>
                         <span className="text-3xl font-black text-secondary italic tracking-tighter">{formatCurrency(q.value)}</span>
                      </div>
                      
                      <div className="flex gap-3">
                        {q.status === QuoteStatus.OPEN && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              const msg = `-------------------------------
     *RETORNO SONO SHOW*
-------------------------------
Olá *${q.clientName}*, tudo bem?

Passando para saber se conseguiu avaliar o orçamento do(a) *${q.product}* que fizemos no dia ${formatDate(q.createdAt)}.🛋️⭐

Alguma dúvida que eu possa ajudar? O senhor(a) pretende voltar hoje para finalizarmos?

Estarei te aguardando! ✨🤝
-------------------------------`;
                              window.open(getWhatsAppLink(q.clientPhone, msg), '_blank');
                            }}
                            className="w-14 h-14 rounded-[28px] bg-emerald-500/10 flex items-center justify-center text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all shadow-lg hover:shadow-emerald-500/20"
                          >
                            <MessageCircle size={26} />
                          </button>
                        )}
                        <div className="w-14 h-14 rounded-[28px] bg-white/5 flex items-center justify-center text-slate-400 group-hover:text-white group-hover:bg-white/10 transition-all">
                          <ChevronRight size={26} />
                        </div>
                      </div>
                   </div>

                   {/* Glass Reflection */}
                   <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
                </motion.div>
              ))}

              {filteredQuotes.length === 0 && (
                <div className="col-span-full py-48 border-2 border-dashed border-white/5 rounded-[60px] flex flex-col items-center justify-center bg-white/[0.01]">
                   <div className="w-24 h-24 bg-slate-900/50 rounded-full flex items-center justify-center text-slate-700 mb-8 border border-white/5">
                      <Search size={44} />
                   </div>
                   <p className="text-xl font-black text-slate-600 uppercase tracking-widest text-center leading-relaxed">Nenhum registro ativo<br/><span className="text-sm font-bold opacity-40 tracking-normal capitalize">Tente ajustar seus filtros ou cadastre um novo cliente</span></p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'settings' && (
           <motion.div 
            key="settings"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col gap-8 max-w-2xl"
           >
              <h2 className="text-3xl font-black text-white px-2">Configurações</h2>
              <div className="grid gap-4">
                 <ExpandableSection title="Perfil do Usuário" defaultOpen={true}>
                    <div className="grid gap-4 pt-4">
                       <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase">Nome Completo</label>
                          <input className="bg-slate-900 border border-slate-800 p-3 rounded-xl focus:border-secondary outline-none transition-all" defaultValue={currentUser.name} />
                       </div>
                       <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase">Email</label>
                          <input className="bg-slate-900 border border-slate-800 p-3 rounded-xl focus:border-secondary outline-none transition-all" defaultValue={currentUser.email} />
                       </div>
                    </div>
                 </ExpandableSection>

                 <ExpandableSection title="Gestão de Acesso">
                    <div className="p-4 flex flex-col gap-4">
                       <p className="text-xs text-slate-500 font-medium leading-relaxed italic">
                          Deseja alternar para outra conta Google ou encerrar sua sessão atual neste dispositivo?
                       </p>
                       <button 
                          onClick={handleLogout}
                          className="w-full py-4 bg-slate-800/50 hover:bg-slate-800 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2 border border-white/5 group"
                       >
                          <LogOut size={16} className="text-secondary group-hover:scale-110 transition-transform" />
                          Sair da Conta / Trocar de Usuário
                       </button>
                    </div>
                 </ExpandableSection>

                 <ExpandableSection title="Preferências do Sistema">
                    <div className="p-4 flex flex-col gap-4">
                       {currentUser.role === UserRole.MANAGER && (
                         <div className="flex flex-col gap-1 pb-4 border-b border-white/5 mb-2">
                            <label className="text-[10px] font-black text-secondary uppercase tracking-widest">Nome da Filial</label>
                            <input 
                              className="bg-slate-900 border border-slate-800 p-3 rounded-xl focus:border-secondary outline-none transition-all text-white font-bold" 
                              value={currentUser.storeName || ''} 
                              onChange={(e) => setCurrentUser({...currentUser, storeName: e.target.value})}
                              placeholder="Ex: Sono Show - Centro"
                            />
                            <p className="text-[8px] text-slate-500 font-bold uppercase mt-1">Este nome aparecerá para toda a sua equipe de consultores.</p>
                         </div>
                       )}
                       <label className="flex items-center justify-between cursor-pointer group">
                          <span className="text-sm font-bold text-slate-400 group-hover:text-white transition-colors">Notificações por WhatsApp</span>
                          <div className="w-10 h-6 bg-secondary rounded-full p-1 flex justify-end"><div className="w-4 h-4 bg-slate-950 rounded-full" /></div>
                       </label>
                       <label className="flex items-center justify-between cursor-pointer group">
                          <span className="text-sm font-bold text-slate-400 group-hover:text-white transition-colors">Alertas de Retorno Crítico</span>
                          <div className="w-10 h-6 bg-secondary rounded-full p-1 flex justify-end"><div className="w-4 h-4 bg-slate-950 rounded-full" /></div>
                       </label>
                    </div>
                 </ExpandableSection>

                 {currentUser?.storeId && (
                    <ExpandableSection title="Zona de Perigo">
                       <div className="p-4 flex flex-col gap-4">
                          <div className="p-4 bg-rose-500/5 rounded-2xl border border-rose-500/10 flex flex-col gap-4">
                             <div className="flex items-start gap-4">
                                <div className="p-3 bg-rose-500/10 rounded-xl text-rose-500">
                                   <AlertCircle size={24} />
                                </div>
                                <div className="flex-1">
                                   <p className="text-sm font-bold text-white">Desvincular-se da Unidade</p>
                                   <p className="text-xs text-slate-500 font-medium leading-relaxed">
                                      Ao sair da unidade <span className="text-white font-bold">{currentUser.storeName}</span>, você perderá acesso aos orçamentos e à equipe imediatamente. Como gestor, você poderá criar uma nova filial após sair desta.
                                   </p>
                                </div>
                             </div>
                             
                             <button 
                                onClick={async () => {
                                   if (window.confirm("Você tem certeza que deseja SAIR desta equipe? Esta ação é imediata.")) {
                                      try {
                                         await firebaseService.leaveStore(currentUser.id);
                                         setCurrentUser({ ...currentUser, storeId: undefined, storeName: undefined });
                                         setActiveTab('dashboard');
                                      } catch (e) {
                                         console.error("Erro ao desvincular:", e);
                                      }
                                   }
                                }}
                                className="w-full py-4 bg-rose-500 hover:bg-rose-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-rose-500/20"
                             >
                                <LogOut size={16} />
                                Sair da Unidade Agora
                             </button>
                          </div>
                       </div>
                    </ExpandableSection>
                 )}
              </div>
           </motion.div>
        )}

        {activeTab === 'team' && (
          <motion.div 
            key="team"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-8"
          >
            {!currentUser.storeId || (!currentStore && !isJoining) ? (
              <div className="flex flex-col items-center justify-center py-20 gap-8 text-center bg-slate-900/30 rounded-[40px] border border-white/5">
                <div className="w-20 h-20 bg-secondary/10 rounded-full flex items-center justify-center text-secondary">
                  <ShieldCheck size={40} />
                </div>
                <div className="max-w-md flex flex-col gap-2 px-6">
                  <h3 className="text-2xl font-black text-white italic">
                    {!currentUser.storeId ? 'Vincule-se a uma Unidade' : 'Unidade não encontrada'}
                  </h3>
                  <p className="text-slate-400 text-sm">
                    {currentUser.role === UserRole.MANAGER 
                      ? (currentUser.storeId ? 'A unidade vinculada ao seu perfil não foi encontrada. Você pode fundar uma nova.' : 'Como gestor, você precisa fundar uma unidade para começar a gerenciar sua equipe e orçamentos.')
                      : (currentUser.storeId ? 'A unidade vinculada ao seu perfil não foi encontrada. Verifique com seu gestor.' : 'Insira o código de convite enviado pelo seu gerente para se afiliar à sua loja e começar a vender.')}
                  </p>
                </div>

                {currentUser.role === UserRole.MANAGER ? (
                  <div className="w-full max-w-sm px-6 flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                       <input 
                         type="text" 
                         placeholder="Nome da Unidade (ex: Shopping Rio Sul)" 
                         className="register-input"
                         id="newStoreName"
                       />
                       <input 
                         type="text" 
                         placeholder="Código Personalizado (Opcional, min 4 letras)" 
                         className="register-input text-xs"
                         id="newStoreCustomCode"
                         maxLength={15}
                       />
                    </div>
                    <button 
                      onClick={async () => {
                        const input = document.getElementById('newStoreName') as HTMLInputElement;
                        const customCodeInput = document.getElementById('newStoreCustomCode') as HTMLInputElement;
                        if (!input.value) return;
                        try {
                          setIsJoining(true);
                          const store = await firebaseService.createStore(input.value, currentUser, customCodeInput.value || undefined);
                          setCurrentUser({ ...currentUser, storeId: store.id, storeName: store.name });
                        } catch (e) {
                          console.error(e);
                        } finally {
                          setIsJoining(false);
                        }
                      }}
                      className="btn-primary py-4 rounded-2xl font-black uppercase text-xs"
                      disabled={isJoining}
                    >
                      {isJoining ? 'Criando...' : 'Fundar Unidade Estratégica'}
                    </button>
                  </div>
                ) : (
                  <div className="w-full max-w-sm px-6 flex flex-col gap-4">
                    <input 
                      type="text" 
                      placeholder="Código de Convite (ex: A1B2C3)" 
                      className="register-input text-center text-xl tracking-[0.5em] font-black uppercase"
                      id="joinCodeInput"
                    />
                    <button 
                      onClick={async () => {
                        const input = document.getElementById('joinCodeInput') as HTMLInputElement;
                        if (!input.value) return;
                        try {
                          setIsJoining(true);
                          setJoinError(null);
                          const store = await firebaseService.joinStore(input.value, currentUser);
                          setCurrentUser({ ...currentUser, storeId: store.id, storeName: store.name });
                        } catch (e: any) {
                          setJoinError(e.message);
                        } finally {
                          setIsJoining(false);
                        }
                      }}
                      className="btn-primary py-4 rounded-2xl font-black uppercase text-xs"
                      disabled={isJoining}
                    >
                      {isJoining ? 'Processando...' : 'Entrar na Equipe'}
                    </button>
                    {joinError && <p className="text-rose-500 text-[10px] font-bold uppercase">{joinError}</p>}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex justify-between items-start mb-8">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-3xl font-black text-white italic leading-none">Minha Equipe</h2>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest flex items-center gap-2">
                       <Store size={14} className="text-secondary" />
                       Unidade: <span className="text-secondary">{currentUser.storeName}</span>
                    </p>
                  </div>
                  
                  {currentUser.role === UserRole.MANAGER && (
                    <div className="flex flex-col items-end gap-3 glass-card p-5 rounded-[32px] border border-white/5 shadow-2xl min-w-[340px]">
                       {!currentStore ? (
                          <div className="flex items-center gap-3 py-6 px-10">
                             <Loader2 size={24} className="animate-spin text-secondary" />
                             <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Carregando convite...</span>
                          </div>
                       ) : (
                          <div className="flex flex-col gap-4 w-full">
                             <div className="flex flex-col gap-1.5 w-full">
                                <div className="flex justify-between items-center">
                                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Link de Convite (Standalone)</p>
                                   <div className="flex gap-2">
                                      <button 
                                        onClick={() => {
                                          const link = `${window.location.origin}${window.location.pathname}?join=${currentStore.joinCode}`;
                                          window.open(link, '_blank');
                                        }}
                                        className="text-slate-500 hover:text-secondary transition-colors"
                                        title="Abrir em Nova Aba"
                                      >
                                        <ExternalLink size={14} />
                                      </button>
                                   </div>
                                </div>
                                
                                <div className="flex gap-2 items-center w-full">
                                   <div className="relative flex-1 group">
                                      <input 
                                         ref={inviteLinkRef}
                                         readOnly 
                                         value={`${window.location.origin}${window.location.pathname}?join=${currentStore.joinCode}`}
                                         className="bg-slate-950 border border-white/5 py-4 px-4 rounded-2xl text-[11px] text-slate-400 font-mono outline-none w-full focus:border-secondary transition-all select-all pr-12"
                                         onClick={(e) => (e.target as HTMLInputElement).select()}
                                      />
                                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700 group-hover:text-secondary transition-colors pointer-events-none">
                                         <Store size={16} />
                                      </div>
                                   </div>
                                   
                                   <button 
                                      onClick={async () => {
                                         if (!inviteLinkRef.current) return;
                                         const text = inviteLinkRef.current.value;
                                         inviteLinkRef.current.select();
                                         inviteLinkRef.current.setSelectionRange(0, 99999);
                                         
                                         let success = false;
                                         try {
                                            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                                               await navigator.clipboard.writeText(text);
                                               success = true;
                                            }
                                         } catch (err) {
                                            console.warn('Clipboard API failed, trying execCommand', err);
                                         }
                                         
                                         if (!success) {
                                            try {
                                               success = document.execCommand('copy');
                                            } catch (err) {
                                               console.error('execCommand failed', err);
                                            }
                                         }
                                         
                                         if (success) {
                                            setCopyFeedback(true);
                                            setTimeout(() => setCopyFeedback(false), 3000);
                                         } else {
                                            alert(`CÓDIGO: ${currentStore.joinCode}\n\nPor favor, copie o link acima manualmente.`);
                                         }
                                      }}
                                      className={cn(
                                         "h-14 w-14 rounded-2xl transition-all shadow-lg flex flex-col items-center justify-center shrink-0 gap-1",
                                         copyFeedback ? "bg-emerald-500 text-white shadow-emerald-500/20" : "bg-secondary text-slate-950 hover:scale-105"
                                      )}
                                   >
                                      {copyFeedback ? <Check size={20} /> : <Copy size={20} />}
                                      <span className="text-[8px] font-black uppercase">{copyFeedback ? 'OK!' : 'COPIAR'}</span>
                                    </button>
                                 </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 w-full">
                                 <button 
                                    onClick={async () => {
                                       const appUrl = (import.meta as any).env?.VITE_APP_URL || `${window.location.origin}${window.location.pathname}`;
                                       const joinLink = `${appUrl}${appUrl.endsWith('/') ? '' : '/'}?join=${currentStore.joinCode}`;
                                       const whatsappText = `*CONVITE: EQUIPE SONO SHOW*\n\nOlá! Você foi convidado para integrar a força de vendas da unidade *${currentUser.storeName}*.\n\n🚀 *Acesse o Sistema:*\n${joinLink}\n\n🔑 *Código de Acesso:* ${currentStore.joinCode}\n\n_Ao entrar, você terá acesso imediato aos orçamentos, dashboard de metas e ferramentas de conversão estratégica._`;

                                       if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
                                          try {
                                             await navigator.share({
                                                title: 'Convite AtendePro',
                                                text: `Junte-se à unidade ${currentUser.storeName}`,
                                                url: appUrl
                                             });
                                          } catch (err) {
                                             window.open(`https://wa.me/?text=${encodeURIComponent(whatsappText)}`, '_blank');
                                          }
                                       } else {
                                          window.open(`https://wa.me/?text=${encodeURIComponent(whatsappText)}`, '_blank');
                                       }
                                    }}
                                    className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                                 >
                                    <MessageCircle size={14} />
                                    WhatsApp
                                 </button>
                                 
                                 <button 
                                    onClick={() => {
                                      if (window.confirm("Deseja criar uma NOVA unidade? Para isso, você será desvinculado desta unidade atual primeiro.")) {
                                         setActiveTab('settings');
                                         // Scroll to danger zone or explain
                                         setTimeout(() => {
                                           alert("Role para baixo até 'ZONA DE PERIGO' e clique em 'Sair da Unidade'. Depois você poderá criar a nova.");
                                         }, 500);
                                      }
                                   }}
                                   className="flex-1 py-4 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 border border-white/5"
                                >
                                   <PlusCircle size={14} />
                                   Nova Unidade
                                </button>
                             </div>

                             {copyFeedback && (
                                <motion.div 
                                  initial={{ opacity: 0, scale: 0.9 }} 
                                  animate={{ opacity: 1, scale: 1 }} 
                                  className="flex items-center justify-center gap-2 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-[10px] font-black text-emerald-500 uppercase"
                                >
                                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                  Link copiado! Envie por WhatsApp.
                                </motion.div>
                             )}
                             
                             <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex flex-col gap-2">
                                <p className="text-[9px] font-black text-amber-500 uppercase flex items-center gap-2">
                                   <AlertCircle size={12} /> Ajuda com o Link
                                </p>
                                <p className="text-[9px] text-slate-400 leading-tight">
                                   Se o vendedor ver a tela "History" do Google ao clicar, você está compartilhando o link de <span className="text-white font-bold">DESENVOLVIMENTO</span>.
                                </p>
                                <p className="text-[9px] text-slate-400 leading-tight">
                                   Para funcionar com todos, clique no botão <span className="text-white font-bold">"SHARE"</span> no topo da página do Google AI Studio e use o link que ele gerar.
                                </p>
                             </div>
                             
                             <p className="text-[9px] text-center text-slate-500 italic bg-slate-950/50 py-2 rounded-xl border border-white/[0.02]">
                                Atenção: Não utilize o link da barra de endereços do seu navegador. Utilize o botão WhatsApp acima.
                             </p>
                          </div>
                       )}
                    </div>
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                   {teamMembers.map(member => {
                     const memberQuotes = quotes.filter(q => q.salespersonId === member.id);
                     const totalSales = memberQuotes.reduce((acc, q) => acc + (q.status === QuoteStatus.CLOSED ? q.value : 0), 0);
                     const conversion = memberQuotes.length > 0 ? (memberQuotes.filter(q => q.status === QuoteStatus.CLOSED).length / memberQuotes.length * 100).toFixed(0) : 0;
                     
                     return (
                      <div key={member.id} className="glass-card p-6 rounded-3xl flex flex-col gap-4 border border-white/[0.05] relative overflow-hidden group">
                         <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg transition-all bg-slate-800 text-slate-300">
                              {member.name.charAt(0)}
                            </div>
                            <div>
                               <p className="font-bold text-white group-hover:text-secondary transition-colors">{member.name}</p>
                               <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">{member.role === UserRole.MANAGER ? 'Gestor' : 'Consultor'}</p>
                            </div>
                         </div>
                         
                         <div className="grid grid-cols-2 gap-4 mt-1">
                            <div className="bg-slate-950/50 p-3 rounded-2xl border border-white/[0.02]">
                               <p className="text-[8px] text-slate-500 font-black uppercase mb-1">Faturado</p>
                               <p className="text-sm font-black text-emerald-500">{formatCurrency(totalSales)}</p>
                            </div>
                            <div className="bg-slate-950/50 p-3 rounded-2xl border border-white/[0.02]">
                               <p className="text-[8px] text-slate-500 font-black uppercase mb-1">Conversão</p>
                               <p className="text-sm font-black text-secondary">{conversion}%</p>
                            </div>
                         </div>
                         
                         <button className="w-full py-2.5 rounded-xl bg-slate-800/50 text-[10px] font-black text-slate-300 uppercase tracking-widest hover:bg-slate-700 transition-all">Ver Relatório Detalhado</button>
                      </div>
                     );
                   })}
                </div>
              </>
            )}
          </motion.div>
        )}

        {activeTab === 'stores' && (
          <motion.div 
            key="stores"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-8"
          >
            <div className="flex justify-between items-end">
              <div className="flex flex-col gap-1">
                <h2 className="text-3xl font-black text-white italic leading-none">Controle de Filiais</h2>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Painel de Gestão do Diretor (Recurso <span className="text-secondary">PRO PREMIUM</span>)</p>
              </div>
              <button 
                onClick={() => {
                  const name = prompt("Nome da Nova Filial:");
                  if(name) setStores([...stores, { id: Math.random().toString(), name, manager: 'Não Definido', managerId: '', total: 0, status: 'Novo' }]);
                }}
                className="btn-primary py-3 px-6 rounded-2xl flex items-center gap-2 group"
              >
                <Plus size={18} />
                <span className="text-xs font-black uppercase">Criar Nova Unidade</span>
              </button>
            </div>
            
            <div className="glass-card rounded-[32px] overflow-hidden border border-white/5">
               <table className="w-full">
                  <thead className="bg-slate-900/50 border-b border-slate-800">
                    <tr>
                      <th className="p-6 text-[10px] font-black uppercase tracking-widest text-slate-500">Unidade</th>
                      <th className="p-6 text-[10px] font-black uppercase tracking-widest text-slate-500">Gestor Responsável</th>
                      <th className="p-6 text-[10px] font-black uppercase tracking-widest text-slate-500">Faturamento</th>
                      <th className="p-6 text-[10px] font-black uppercase tracking-widest text-slate-500">Status</th>
                      <th className="p-6 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/30">
                    {stores.map(store => (
                      <tr key={store.id} className="hover:bg-slate-800/20 transition-colors group">
                        <td className="p-6">
                           <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-secondary/10 flex items-center justify-center text-secondary font-black text-xs">
                                {store.name.charAt(0)}
                              </div>
                              <span className="font-bold text-white group-hover:text-secondary transition-colors underline decoration-secondary/0 hover:decoration-secondary cursor-pointer" onClick={() => {
                                const nn = prompt("Novo Nome da Filial:", store.name);
                                if(nn) setStores(stores.map(s => s.id === store.id ? {...s, name: nn} : s));
                              }}>{store.name}</span>
                           </div>
                        </td>
                        <td className="p-6">
                           <span className="text-sm text-slate-300 font-bold hover:text-white cursor-pointer" onClick={() => {
                             const nm = prompt("Nome do Gerente Responsável:", store.manager);
                             if(nm) setStores(stores.map(s => s.id === store.id ? {...s, manager: nm} : s));
                           }}>{store.manager}</span>
                        </td>
                        <td className="p-6 text-emerald-500 font-black">{formatCurrency(store.total)}</td>
                        <td className="p-6 uppercase">
                           <span className={cn(
                             "text-[10px] font-black px-3 py-1 rounded-full",
                             store.status === 'Bateu Meta' ? "bg-emerald-500/10 text-emerald-500" : 
                             store.status === 'Abaixo Meta' ? "bg-rose-500/10 text-rose-500" : "bg-blue-500/10 text-blue-500"
                           )}>
                             {store.status}
                           </span>
                        </td>
                        <td className="p-6 text-right">
                           <button className="text-[10px] font-black text-rose-500/50 hover:text-rose-500 uppercase tracking-widest" onClick={() => {
                             if(confirm("Deseja realmente REMOVER esta unidade?")) setStores(stores.filter(s => s.id !== store.id));
                           }}>Excluir</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
               </table>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/20 p-6 rounded-[32px] flex items-center gap-6">
               <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-slate-950 flex-shrink-0">
                  <Zap size={24} />
               </div>
               <div>
                  <h4 className="text-white font-black text-sm uppercase tracking-widest">Controle de Segurança</h4>
                  <p className="text-slate-500 text-xs mt-1">Como Diretor, você tem autonomia total para redefinir gerentes e criar novas estruturas de venda. Mudanças aqui afetam o acesso dos usuários em tempo real.</p>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
