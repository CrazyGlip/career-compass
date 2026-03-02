
import React from 'react';

interface BottomNavProps {
    activeTab: 'dashboard' | 'shorts' | 'news';
    onSelect: (tab: 'dashboard' | 'shorts' | 'news') => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelect }) => {
    return (
        <div className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-100 dark:border-white/5 h-20 flex justify-around items-center z-50 pb-safe transition-all duration-300">
            <button 
                onClick={() => onSelect('dashboard')}
                className={`flex flex-col items-center justify-center w-full h-full transition-all ${activeTab === 'dashboard' ? 'text-primary dark:text-white' : 'text-slate-400'}`}
            >
                <div className={`p-1.5 rounded-2xl transition-all ${activeTab === 'dashboard' ? 'bg-primary/5' : ''}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 ${activeTab === 'dashboard' ? 'fill-current' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                </div>
                <span className={`text-[10px] font-bold mt-1 uppercase tracking-tighter ${activeTab === 'dashboard' ? 'opacity-100' : 'opacity-60'}`}>Главная</span>
            </button>

            <button 
                onClick={() => onSelect('shorts')}
                className={`flex flex-col items-center justify-center w-full h-full transition-all ${activeTab === 'shorts' ? 'text-primary dark:text-white' : 'text-slate-400'}`}
            >
                <div className={`p-1.5 rounded-2xl transition-all ${activeTab === 'shorts' ? 'bg-primary/5' : ''}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 ${activeTab === 'shorts' ? 'fill-current' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </div>
                <span className={`text-[10px] font-bold mt-1 uppercase tracking-tighter ${activeTab === 'shorts' ? 'opacity-100' : 'opacity-60'}`}>Видео</span>
            </button>

            <button 
                onClick={() => onSelect('news')}
                className={`flex flex-col items-center justify-center w-full h-full transition-all ${activeTab === 'news' ? 'text-primary dark:text-white' : 'text-slate-400'}`}
            >
                <div className={`p-1.5 rounded-2xl transition-all ${activeTab === 'news' ? 'bg-primary/5' : ''}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 ${activeTab === 'news' ? 'fill-current' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                    </svg>
                </div>
                <span className={`text-[10px] font-bold mt-1 uppercase tracking-tighter ${activeTab === 'news' ? 'opacity-100' : 'opacity-60'}`}>Новости</span>
            </button>
        </div>
    );
};

export default BottomNav;
