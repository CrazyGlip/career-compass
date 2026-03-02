
import React, { useEffect, useState, useRef } from 'react';
import type { View } from '../types';
import { api } from '../services/api';

interface DashboardProps {
  setView: (view: View) => void;
  user?: any;
  achievementProgress?: {
    unlocked: number;
    total: number;
  };
}

const DashboardScreen: React.FC<DashboardProps> = ({ setView, user, achievementProgress }) => {
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'offline'>('idle');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!navigator.onLine) setSyncStatus('offline');
    window.addEventListener('offline', () => setSyncStatus('offline'));
    window.addEventListener('online', () => setSyncStatus('idle'));
    if (navigator.onLine) {
      setSyncStatus('syncing');
      api.syncData().then(() => setSyncStatus('idle'));
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener('offline', () => {});
      window.removeEventListener('online', () => {});
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // FIXED: Menu items reduced to 3 as requested
  const menuItems = [
    { label: 'Мой План', icon: 'near_me', view: { name: 'myPlan' } as View },
    { label: 'Калькулятор', icon: 'calculate', view: { name: 'profile' } as View },
    { label: 'Настройки', icon: 'settings', view: { name: 'settings' } as View },
  ];

  // Dynamic progress calculation
  const unlockedCount = achievementProgress?.unlocked || 0;
  const totalCount = achievementProgress?.total || 1;
  const progressPercent = Math.round((unlockedCount / totalCount) * 100);

  return (
    <div className="space-y-6 animate-fade-in pb-10 max-w-7xl mx-auto w-full">
      {/* HEADER: INTEGRATED SYNC / AUTH / BURGER */}
      <header className="flex justify-between items-center pt-8 pb-6 px-2">
        <div className="flex flex-col">
          <h1 className="font-display font-bold text-3xl tracking-tight leading-tight text-primary dark:text-white">
            Карьерный<br/>Компас
          </h1>
          <p className="text-[13px] font-medium text-slate-400 mt-1 uppercase tracking-wider">Навигатор будущего</p>
        </div>
        
        <div className="flex gap-2 items-center">
          {/* Sync Indicator (Cloud) */}
          <div className="w-11 h-11 flex items-center justify-center rounded-full bg-primary/5 dark:bg-white/5 border border-primary/10 dark:border-white/10 text-primary dark:text-white transition-all shadow-sm">
             <span className={`material-symbols-outlined text-[24px] ${syncStatus === 'syncing' ? 'animate-pulse text-sky-500' : syncStatus === 'offline' ? 'text-red-500 opacity-50' : 'text-primary dark:text-white'}`}>
                {syncStatus === 'offline' ? 'cloud_off' : 'cloud_queue'}
             </span>
          </div>

          {/* Auth Indicator (User Profile) */}
          <button 
            onClick={() => setView({ name: user ? 'profile' : 'auth' })}
            className="w-11 h-11 flex items-center justify-center rounded-full bg-primary/5 dark:bg-white/5 border border-primary/10 dark:border-white/10 overflow-hidden transition-all shadow-sm active:scale-95"
          >
            {user?.user_metadata?.avatar_url ? (
                <img src={user.user_metadata.avatar_url} className="w-full h-full object-cover" alt="Profile" />
            ) : user ? (
                <div className="w-full h-full flex items-center justify-center bg-indigo-500 text-white font-bold text-lg">
                    {user.email?.[0].toUpperCase()}
                </div>
            ) : (
                <span className="material-symbols-outlined text-[24px] text-primary dark:text-white">person</span>
            )}
          </button>

          {/* Burger Menu (Single Hub) */}
          <div className="relative" ref={menuRef}>
            <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="w-11 h-11 flex items-center justify-center rounded-full bg-primary/5 dark:bg-white/5 border border-primary/10 dark:border-white/10 text-primary dark:text-white transition-all shadow-sm active:scale-95"
            >
                <span className="material-symbols-outlined text-[24px]">{isMenuOpen ? 'close' : 'menu'}</span>
            </button>
            
            {isMenuOpen && (
                <div className="absolute right-0 mt-3 w-64 bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 py-3 z-[100] overflow-hidden animate-fade-in-up">
                    <div className="px-5 py-2 mb-2 border-b border-slate-100 dark:border-white/5">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Главное меню</span>
                    </div>
                    {menuItems.map(item => (
                        <button
                            key={item.label}
                            onClick={() => { setView(item.view); setIsMenuOpen(false); }}
                            className="w-full text-left px-5 py-3.5 flex items-center gap-4 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group"
                        >
                            <span className="material-symbols-outlined text-primary/40 group-hover:text-primary transition-colors">{item.icon}</span>
                            <span className="font-bold text-sm">{item.label}</span>
                        </button>
                    ))}
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-white/5 px-5">
                         <div className="h-1" />
                    </div>
                </div>
            )}
          </div>
        </div>
      </header>

      {/* RESPONSIVE GRID: 2 cols on mobile, 4 on tablet/desktop */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 px-2">
        {/* HERO: MY PLAN - Linked to Achievement Progress */}
        <button 
          onClick={() => setView({ name: 'myPlan' })}
          className="col-span-2 bg-fresh-green dark:bg-emerald-900/40 rounded-4xl p-8 text-left border border-primary/5 dark:border-white/5 shadow-sm relative overflow-hidden group transition-all active:scale-[0.98]"
        >
          <div className="relative z-10 h-full flex flex-col justify-between">
            <div className="flex justify-between items-center mb-10">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full">
                <span className="material-symbols-outlined text-primary text-[18px]">workspace_premium</span>
                <span className="text-primary text-[11px] font-bold uppercase tracking-widest whitespace-nowrap">Достижение {unlockedCount} из {totalCount}</span>
              </div>
              <span className="text-primary/60 text-xs font-semibold">{progressPercent}% завершено</span>
            </div>
            <div>
                <h2 className="font-display font-bold text-3xl text-primary dark:text-white mb-2 leading-none">Мой План</h2>
                <p className="text-primary/70 dark:text-emerald-100/70 text-sm mb-6 max-w-[200px] font-medium leading-snug">Выбор направления обучения и личный прогресс</p>
                <div className="w-full md:w-fit px-8 bg-primary text-white py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/20">
                  Продолжить путь
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </div>
            </div>
          </div>
          <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-primary/5 rounded-full blur-2xl"></div>
        </button>

        {/* HERO: GAME ZONE */}
        <button 
          onClick={() => setView({ name: 'gameCenter' })}
          className="col-span-2 bg-matte-butter dark:bg-yellow-900/20 rounded-4xl p-8 flex justify-between items-center relative overflow-hidden border border-primary/5 dark:border-white/5 active:scale-[0.98] transition-transform text-left"
        >
          <div className="relative z-10">
            <h3 className="font-display font-bold text-2xl text-primary dark:text-white leading-tight">Игровая Зона</h3>
            <p className="text-primary/70 dark:text-yellow-100/60 text-sm font-medium mt-1">Прокачай скиллы в игре</p>
          </div>
          <div className="w-16 h-16 bg-primary rounded-3xl flex items-center justify-center rotate-12 shadow-xl shrink-0 border-2 border-white/20">
             <span className="material-symbols-outlined text-white text-[40px]">rocket_launch</span>
          </div>
        </button>

        {/* BENTO TILES: 1x1 */}
        <button onClick={() => setView({ name: 'specialties' })} className="aspect-square bg-matte-rose dark:bg-rose-900/20 rounded-3xl p-6 flex flex-col justify-between border border-primary/5 dark:border-white/5 active:scale-95 transition-transform text-left group">
          <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-primary text-[28px]">school</span>
          </div>
          <h3 className="font-display font-bold text-xl text-primary dark:text-white leading-[1.1]">На кого<br/>учиться?</h3>
        </button>

        <button onClick={() => setView({ name: 'educationTypeSelection' })} className="aspect-square bg-matte-indigo dark:bg-indigo-900/20 rounded-3xl p-6 flex flex-col justify-between border border-primary/5 dark:border-white/5 active:scale-95 transition-transform text-left group">
          <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-primary text-[28px]">location_on</span>
          </div>
          <div>
            <h3 className="font-display font-bold text-xl text-primary dark:text-white leading-[1.1] mb-1">Где<br/>учиться?</h3>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Каталог СПО</p>
          </div>
        </button>

        <button onClick={() => setView({ name: 'quiz' })} className="aspect-square bg-matte-peach dark:bg-orange-900/20 rounded-3xl p-6 flex flex-col justify-between border border-primary/5 dark:border-white/5 active:scale-95 transition-transform text-left group">
          <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-primary text-[28px]">psychology</span>
          </div>
          <h3 className="font-display font-bold text-xl text-primary dark:text-white leading-[1.1]">Тест:<br/>Кто ты?</h3>
        </button>

        <button onClick={() => setView({ name: 'top50' })} className="aspect-square bg-matte-lavender dark:bg-purple-900/20 rounded-3xl p-6 flex flex-col justify-between border border-primary/5 dark:border-white/5 active:scale-95 transition-transform text-left group">
          {/* FIXED: Unified icon style to match other tiles */}
          <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-primary text-[28px]">workspace_premium</span>
          </div>
          <div>
            <h3 className="font-display font-bold text-2xl text-primary dark:text-white leading-none tracking-tight">Top 30</h3>
            <p className="text-slate-400 text-[11px] font-medium mt-1">Рейтинг 2025</p>
          </div>
        </button>

        {/* BOTTOM COMPACT TILES: Full width on mobile, 2 cols on tablet */}
        <button onClick={() => setView({ name: 'profile' })} className="col-span-2 bg-matte-mint dark:bg-emerald-900/10 rounded-4xl p-5 flex items-center gap-4 border border-primary/5 dark:border-white/5 active:scale-95 transition-transform shadow-sm text-left">
          <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-md shrink-0">
            <span className="material-symbols-outlined text-primary text-[24px]">calculate</span>
          </div>
          <span className="font-display font-bold text-sm text-primary dark:text-white uppercase tracking-widest leading-tight">Калькулятор<br/>баллов</span>
        </button>

        <button onClick={() => setView({ name: 'calendar' })} className="col-span-2 bg-matte-blue dark:bg-sky-900/10 rounded-4xl p-5 flex items-center gap-4 border border-primary/5 dark:border-white/5 active:scale-95 transition-transform shadow-sm text-left">
          <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-md shrink-0">
            <span className="material-symbols-outlined text-primary text-[24px]">calendar_today</span>
          </div>
          <span className="font-display font-bold text-sm text-primary dark:text-white uppercase tracking-widest leading-tight">Календарь<br/>событий</span>
        </button>
      </div>
    </div>
  );
};

export default DashboardScreen;
