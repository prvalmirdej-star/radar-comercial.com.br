import React, { useState } from 'react';
import { LogIn, ShieldCheck, Zap, ChevronRight, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { User, UserRole } from '../types';
import { signInWithGoogle } from '../lib/firebase';
import { firebaseService } from '../lib/firebaseService';

interface LoginProps {
  onLogin: (user: User) => void;
}

export const LoginView: React.FC<LoginProps> = ({ onLogin }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async (role: UserRole) => {
    setLoading(true);
    setError(null);
    try {
      const firebaseUser = await signInWithGoogle();
      if (firebaseUser) {
        // Check if profile exists, if not create one with the selected role for this demo
        let profile = await firebaseService.getUserProfile(firebaseUser.uid);
        
        if (!profile) {
          profile = {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || 'Usuário',
            email: firebaseUser.email || '',
            role: role,
            lastAccess: new Date().toLocaleString(),
          };
          await firebaseService.createUserProfile(profile);
        } else if (profile.role !== role) {
          // For demo purposes, we allow switching roles during login, 
          // but in a real app this would be managed by an admin.
          profile.role = role;
          await firebaseService.createUserProfile(profile);
        }
        
        onLogin(profile);
      }
    } catch (err: any) {
      console.error("Login failed", err);
      if (err.code === 'auth/popup-blocked') {
        setError("O login foi bloqueado pelo navegador. Tente abrir o app em uma nova aba ou permitir popups.");
      } else if (err.code === 'auth/unauthorized-domain') {
        setError("Domínio não autorizado. Adicione a URL do app nas configurações do Firebase.");
      } else {
        setError("Falha ao entrar com Google. Verifique sua conexão e configurações do Firebase.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full flex items-center justify-center bg-slate-950 p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-secondary rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full glass-card p-10 rounded-[2.5rem] shadow-2xl relative z-10 flex flex-col gap-8 text-center"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="w-20 h-20 bg-secondary rounded-3xl flex items-center justify-center text-slate-950 shadow-[0_0_40px_rgba(234,179,8,0.3)] rotate-3">
             <Zap size={44} fill="currentColor" />
          </div>
          <div className="mt-4">
            <h1 className="text-3xl font-black tracking-tighter text-white italic">RADAR<span className="text-secondary">COMERCIAL</span></h1>
            <p className="text-slate-500 font-bold text-xs uppercase tracking-[0.2em] mt-1">Conectado ao Firebase</p>
          </div>
        </div>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl animate-in fade-in slide-in-from-top-4 duration-500">
            <p className="text-xs font-bold text-rose-500 uppercase tracking-tight">{error}</p>
            <p className="text-[10px] text-rose-400/60 mt-1">Dica: Se o problema persistir, atualize a página ou clique em "Abrir em nova aba" no canto superior.</p>
          </div>
        )}

        <div className="flex flex-col gap-4">
          <p className="text-slate-400 text-sm italic font-medium">
            Entrar no sistema com sua conta Google:
          </p>
          
          <button 
            disabled={loading}
            onClick={() => handleGoogleLogin(UserRole.SALES)}
            className="w-full bg-slate-800/50 hover:bg-slate-800 border border-slate-700 p-4 rounded-2xl flex items-center justify-between group transition-all disabled:opacity-50"
          >
            <div className="flex items-center gap-4">
               <div className="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center text-slate-400 group-hover:text-secondary whitespace-nowrap italic font-black">
                 V
               </div>
               <div className="text-left">
                 <p className="text-sm font-bold text-white">Consultor de Vendas</p>
                 <p className="text-[10px] text-slate-500 font-bold uppercase">Acesso Individual</p>
               </div>
            </div>
            {loading ? (
              <div className="w-5 h-5 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
            ) : (
              <ChevronRight size={18} className="text-slate-600 group-hover:text-white group-hover:translate-x-1 transition-all" />
            )}
          </button>

          <button 
            disabled={loading}
            onClick={() => handleGoogleLogin(UserRole.MANAGER)}
            className="w-full bg-slate-800/50 hover:bg-slate-800 border border-slate-700 p-4 rounded-2xl flex items-center justify-between group transition-all disabled:opacity-50"
          >
            <div className="flex items-center gap-4">
               <div className="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center text-slate-400 group-hover:text-secondary italic font-black">
                 G
               </div>
               <div className="text-left">
                 <p className="text-sm font-bold text-white">Gestão Tática</p>
                 <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">Visão Geral da Loja</p>
               </div>
            </div>
            {loading ? (
              <div className="w-5 h-5 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
            ) : (
              <ChevronRight size={18} className="text-slate-600 group-hover:text-white group-hover:translate-x-1 transition-all" />
            )}
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 text-slate-600 text-[10px] font-bold uppercase tracking-widest mt-4">
          <ShieldCheck size={14} />
          <span>Autenticação Firebase Segura</span>
        </div>
      </motion.div>
    </div>
  );
};
