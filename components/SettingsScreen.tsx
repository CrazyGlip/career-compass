
import React, { useState } from 'react';
import type { ThemeMode, RecommendationWeights, View } from '../types';
import { seedEvents } from '../services/dbSeeder';
import { getPerformanceReport } from '../utils/performanceObserver';

interface SettingsScreenProps {
    onBack: () => void;
    onReplayOnboarding: () => void;
    currentTheme: ThemeMode;
    onThemeChange: (theme: ThemeMode) => void;
    onReset: () => void;
    onNavigate: (view: View) => void;
}

const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
    <button onClick={onClick} className="flex items-center space-x-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        <span className="font-semibold">Назад</span>
    </button>
);

const ThemeOption: React.FC<{
    label: string;
    value: ThemeMode;
    current: ThemeMode;
    onSelect: (val: ThemeMode) => void;
    icon: React.ReactNode;
}> = ({ label, value, current, onSelect, icon }) => {
    const isSelected = current === value;
    return (
        <button
            onClick={() => onSelect(value)}
            className={`flex-1 py-3 px-2 rounded-xl flex flex-col items-center gap-2 transition-all duration-300 ${isSelected
                    ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/30 scale-[1.02]'
                    : 'bg-slate-100 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
        >
            {icon}
            <span className="text-xs font-bold">{label}</span>
        </button>
    );
};

const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack, onReplayOnboarding, currentTheme, onThemeChange, onReset, recWeights, onUpdateWeights, onNavigate }) => {
    const [loading, setLoading] = useState(false);
    const [logs, setLogs] = useState<string>('Доступно только администраторам...');

    const runPerfTest = () => setLogs(getPerformanceReport());

    const updateEvents = async () => {
        setLoading(true);
        setLogs("📅 Синхронизация афиши событий...");
        try {
            const res = await seedEvents();
            setLogs(prev => prev + '\n' + res.message);
        } catch (e: any) {
            setLogs(prev => prev + `\nОШИБКА: ${e.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="animate-fade-in space-y-6 pb-20">
            <BackButton onClick={onBack} />
            <div className="flex items-center space-x-2 mb-6">
            </div>

            <div className="bg-white dark:bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-white/10">
                <h2 className="text-indigo-500 dark:text-indigo-400 font-bold uppercase text-xs tracking-wider mb-4">Тема оформления</h2>
                <div className="flex gap-3">
                    <ThemeOption label="Светлая" value="light" current={currentTheme} onSelect={onThemeChange} icon={<span className="text-xl">☀️</span>} />
                    <ThemeOption label="Темная" value="dark" current={currentTheme} onSelect={onThemeChange} icon={<span className="text-xl">🌙</span>} />
                    <ThemeOption label="Системная" value="system" current={currentTheme} onSelect={onThemeChange} icon={<span className="text-xl">💻</span>} />
                </div>
            </div>

            <div className="bg-white dark:bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-white/10">
                <h2 className="text-indigo-500 dark:text-indigo-400 font-bold uppercase text-xs tracking-wider mb-4">Система</h2>
                <button
                    onClick={onReplayOnboarding}
                    className="w-full text-left py-3 px-4 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors font-bold text-slate-700 dark:text-slate-200 flex items-center justify-between"
                >
                    <span>Пройти обучение заново</span>
                    <span className="material-symbols-outlined text-sm opacity-40">help</span>
                </button>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 rounded-2xl p-6 shadow-xl border border-red-200 dark:border-red-500/20">
                <button onClick={onReset} className="w-full py-3 text-red-500 dark:text-red-300 font-bold hover:bg-red-500/10 transition-colors">Сбросить локальные данные</button>
            </div>

            <div className="text-center pt-4">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest opacity-30">Версия 2.6.0 • Авторизация по ролям</p>
            </div>
        </div>
    );
};

export default SettingsScreen;
