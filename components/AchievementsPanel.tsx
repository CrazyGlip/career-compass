
import React, { useState, useEffect } from 'react';
import { achievements } from '../data/achievements';
import { safeStorage } from '../services/safeStorage';
import type { Achievement } from '../types';

interface AchievementsPanelProps {
    onAction: (achievement: Achievement) => void;
}

const AchievementsPanel: React.FC<AchievementsPanelProps> = ({ onAction }) => {
    const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
    const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);

    useEffect(() => {
        const loadAchievements = () => {
            const stored = safeStorage.getItem<string[]>('unlockedAchievements');
            if (stored) setUnlockedIds(stored);
        };

        loadAchievements();
        window.addEventListener('achievements_updated', loadAchievements);
        return () => window.removeEventListener('achievements_updated', loadAchievements);
    }, []);

    const handleIconClick = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        setActiveTooltipId(prev => prev === id ? null : id);
    };

    const handleActionClick = (e: React.MouseEvent, achievement: Achievement) => {
        e.stopPropagation();
        if (achievement.targetView) {
            onAction(achievement);
        }
        setActiveTooltipId(null);
    };

    useEffect(() => {
        const closeTooltip = () => setActiveTooltipId(null);
        if (activeTooltipId) {
            window.addEventListener('click', closeTooltip);
        }
        return () => window.removeEventListener('click', closeTooltip);
    }, [activeTooltipId]);

    const progress = Math.round((unlockedIds.length / achievements.length) * 100);

    // Color cycle for icons to match the template's pastel aesthetic
    const getIconStyle = (index: number, isUnlocked: boolean) => {
        // Locked: Grayscale, semi-transparent, dashed border
        if (!isUnlocked) return 'bg-white/40 text-slate-400 border-2 border-dashed border-slate-300/50 grayscale opacity-60 dark:bg-white/5 dark:border-white/10 dark:text-slate-600';

        // Unlocked: Bright white background with colored icons and shadows to pop against the teal card
        const styles = [
            'bg-white text-yellow-600 shadow-md shadow-yellow-900/5',
            'bg-white text-indigo-500 shadow-md shadow-indigo-900/5',
            'bg-white text-pink-500 shadow-md shadow-pink-900/5',
            'bg-white text-emerald-600 shadow-md shadow-emerald-900/5',
            'bg-white text-blue-500 shadow-md shadow-blue-900/5',
            'bg-white text-purple-500 shadow-md shadow-purple-900/5',
            'bg-white text-orange-500 shadow-md shadow-orange-900/5',
            'bg-white text-teal-500 shadow-md shadow-teal-900/5'
        ];
        return styles[index % styles.length];
    };

    return (
        <div className="bg-matte-teal dark:bg-teal-900/20 border border-teal-100 dark:border-teal-800/30 p-6 rounded-[2rem] shadow-sm mb-6 relative isolate overflow-hidden">
            {/* Decorative background blur */}
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/30 dark:bg-white/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="flex justify-between items-center mb-6 px-1 relative z-10">
                <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-black text-teal-900 dark:text-white flex items-center gap-2">
                        <span className="text-2xl">🏆</span>
                        Достижения
                    </h2>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300 bg-white/50 dark:bg-teal-950/30 px-2.5 py-1 rounded-lg backdrop-blur-sm">
                            Уровень {Math.floor(unlockedIds.length / 2) + 1}
                        </span>
                    </div>
                </div>
                <div className="flex flex-col items-end">
                    <span className="text-3xl font-black text-teal-800 dark:text-white leading-none">{progress}%</span>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="h-3 w-full bg-white/50 dark:bg-slate-800/50 rounded-full overflow-hidden mb-8 border border-white/20 dark:border-white/5">
                <div
                    className="h-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-1000 rounded-full shadow-sm"
                    style={{ width: `${progress}%` }}
                />
            </div>

            {/* Grid Layout */}
            <div className="grid grid-cols-4 gap-4 relative z-10">
                {achievements.map((achievement, index) => {
                    const isUnlocked = unlockedIds.includes(achievement.id);
                    const isActive = activeTooltipId === achievement.id;
                    const styleClass = getIconStyle(index, isUnlocked);

                    return (
                        <div key={achievement.id} className="relative flex justify-center">
                            <button
                                onClick={(e) => handleIconClick(e, achievement.id)}
                                className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all duration-300 outline-none active:scale-95
                                    ${styleClass}
                                    ${isActive ? 'ring-4 ring-teal-200 dark:ring-teal-700 scale-110 z-20' : ''}
                                `}
                            >
                                {achievement.icon}
                            </button>

                            {/* Tooltip Popup */}
                            {isActive && (
                                <div
                                    className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-48 bg-slate-900/95 backdrop-blur-xl text-white rounded-2xl p-4 z-50 shadow-2xl border border-white/10 animate-fade-in-up origin-bottom"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <p className="font-bold text-teal-400 text-[10px] uppercase tracking-wider mb-1">{achievement.title}</p>
                                    <p className="text-xs text-slate-300 leading-snug mb-3 font-medium">{achievement.description}</p>

                                    {/* Action button is ALWAYS available if targetView exists, to guide the user */}
                                    {achievement.targetView && (
                                        <button
                                            onClick={(e) => handleActionClick(e, achievement)}
                                            className="w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white font-bold text-[10px] uppercase flex items-center justify-center gap-1 transition-colors border border-white/5"
                                        >
                                            {isUnlocked ? 'ПЕРЕЙТИ' : 'ВЫПОЛНИТЬ'}
                                            <span className="material-symbols-outlined text-xs">arrow_forward</span>
                                        </button>
                                    )}

                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-900/95"></div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default AchievementsPanel;
