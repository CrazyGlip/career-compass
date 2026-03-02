
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { api } from '../services/api';
import type { PlanItem, ChecklistItem, College, Specialty, View, Achievement, UserQuizResult, CalendarEvent } from '../types';
import AchievementsPanel from './AchievementsPanel';
import { safeStorage } from '../services/safeStorage';
import SmartImage from './SmartImage';

// --- CONSTANTS ---
const DDO_TITLES: Record<string, string> = {
    'nature': 'Человек — Природа',
    'tech': 'Человек — Техника',
    'communication': 'Человек — Человек',
    'sign': 'Человек — Знак',
    'art': 'Человек — Образ'
};

// --- HELPER COMPONENTS ---

const AdmissionChanceIndicator: React.FC<{ userScore: number; passingScore: number }> = ({ userScore, passingScore }) => {
    const diff = userScore - passingScore;
    const isHigh = diff >= 0;
    const percent = Math.min(100, Math.max(10, (isHigh ? 75 + (diff * 25) : 40 + (diff * 20))));

    return (
        <div className="mt-3">
            <div className="flex justify-between items-end mb-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Шанс поступления</span>
                <span className={`text-xs font-bold ${isHigh ? 'text-emerald-600' : 'text-amber-500'}`}>
                    {isHigh ? 'Высокий' : 'Нужно подтянуть'} ({passingScore})
                </span>
            </div>
            <div className="h-2 w-full bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden border border-slate-200/50 dark:border-white/5">
                <div
                    className={`h-full rounded-full transition-all duration-1000 ${isHigh ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.4)]' : 'bg-amber-400'}`}
                    style={{ width: `${percent}%` }}
                />
            </div>
        </div>
    );
};

const ChecklistView: React.FC<{ items: ChecklistItem[], onItemToggle: (id: string, val: boolean) => void }> = ({ items, onItemToggle }) => {
    if (!items || items.length === 0) return null;

    const completedCount = items.filter(i => i.isCompleted).length;
    const progress = Math.round((completedCount / items.length) * 100);

    return (
        <div className="mt-4 bg-slate-50/80 dark:bg-slate-900/40 border border-slate-100 dark:border-white/5 rounded-2xl p-3">
            <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Твой чек-лист</span>
                <span className="text-[10px] font-bold text-indigo-400">{progress}%</span>
            </div>
            <div className="space-y-2">
                {items.map(item => (
                    <label key={item.id} className="flex items-start gap-3 cursor-pointer group">
                        <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-all ${item.isCompleted ? 'bg-indigo-500 border-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.3)]' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 group-hover:border-indigo-300'}`}>
                            {item.isCompleted && <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                        </div>
                        <input
                            type="checkbox"
                            className="hidden"
                            checked={item.isCompleted}
                            onChange={(e) => onItemToggle(item.id, e.target.checked)}
                        />
                        <span className={`text-xs font-medium leading-tight transition-colors ${item.isCompleted ? 'text-slate-400 line-through opacity-60' : 'text-slate-600 dark:text-slate-300'}`}>
                            {item.text}
                        </span>
                    </label>
                ))}
            </div>
        </div>
    );
};

const ComparisonModal: React.FC<{
    selectedIds: string[],
    plan: PlanItem[],
    onClose: () => void,
    allSpecialties: Specialty[],
    allColleges: College[]
}> = ({ selectedIds, plan, onClose, allSpecialties, allColleges }) => {

    const firstItem = plan.find(p => p.id === selectedIds[0]);
    const compareType = firstItem?.type || 'specialty';

    const items = selectedIds.map(id => {
        if (compareType === 'specialty') {
            const s = allSpecialties.find(x => x.id === id);
            if (!s) return null;
            const relatedColleges = allColleges.filter(c => c.specialtyIds.includes(s.id));
            const cities = Array.from(new Set(relatedColleges.map(c => c.city))).join(', ');
            return {
                id: s.id,
                img: s.imageUrl,
                title: s.title,
                subtitle: 'Специальность',
                data: {
                    'Средний балл': s.passingScore.toString(),
                    'Срок обучения': s.duration,
                    'Кол-во колледжей': relatedColleges.length.toString(),
                    'Города': cities || 'Нет данных',
                    'Обучение': 'Бюджет / Платное'
                }
            };
        } else {
            const c = allColleges.find(x => x.id === id);
            if (!c) return null;
            return {
                id: c.id,
                img: c.logoUrl,
                title: c.name,
                subtitle: c.city,
                data: {
                    'Средний балл': c.passingScore.toString(),
                    'Населенный пункт': c.city,
                    'Общежитие': c.hasDormitory ? '✅ Есть' : '❌ Нет'
                }
            };
        }
    }).filter(Boolean);

    if (items.length === 0) return null;
    const rowLabels = Object.keys(items[0]!.data);

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-slate-800 rounded-[2rem] w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-white/10">
                <div className="p-5 border-b border-slate-100 dark:border-white/5 flex justify-between items-center bg-indigo-50/50 dark:bg-indigo-900/10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                            <span className="material-symbols-outlined">balance</span>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Сравнение</h2>
                            <p className="text-xs text-slate-500 font-medium">
                                {compareType === 'specialty' ? 'Специальности' : 'Колледжи'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full bg-white dark:bg-slate-700 text-slate-400 hover:text-slate-600 flex items-center justify-center shadow-sm transition-colors">
                        <span className="material-symbols-outlined text-lg">close</span>
                    </button>
                </div>
                <div className="overflow-x-auto p-6">
                    <div className="min-w-[600px]">
                        <div className="flex">
                            <div className="w-40 flex-shrink-0 pt-20 pr-4 text-left">
                                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Критерий</span>
                            </div>
                            {items.map((item) => (
                                <div key={item!.id} className="flex-1 px-2 text-center pb-6 min-w-[160px]">
                                    <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-slate-700 border border-slate-100 dark:border-white/5 mx-auto mb-3 overflow-hidden shadow-sm p-1">
                                        <img src={item!.img} className="w-full h-full object-cover rounded-xl" />
                                    </div>
                                    <span className="text-sm font-bold text-slate-800 dark:text-white line-clamp-2 leading-tight h-10 flex items-center justify-center">{item!.title}</span>
                                </div>
                            ))}
                        </div>
                        {rowLabels.map((label, rowIdx) => (
                            <div key={label} className={`flex items-center py-4 border-t border-slate-100 dark:border-white/5 ${rowIdx % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50/50 dark:bg-slate-900/30'}`}>
                                <div className="w-40 flex-shrink-0 pr-4 text-left">
                                    <span className="text-xs font-bold text-slate-500">{label}</span>
                                </div>
                                {items.map((item) => (
                                    <div key={item!.id + label} className="flex-1 px-2 text-center min-w-[160px]">
                                        <span className={`text-sm font-medium ${label.includes('балл') ? 'text-emerald-600 dark:text-emerald-400 font-black bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded-lg' :
                                            label.includes('Общежитие') ? 'text-slate-800 dark:text-slate-200' :
                                                'text-slate-700 dark:text-slate-300'
                                            }`}>
                                            {(item!.data as any)[label]}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- MAIN SCREEN ---

interface MyPlanScreenProps {
    plan: PlanItem[];
    onRemoveFromPlan: (id: string) => void;
    onUpdateChecklistItem: (planItemId: string, checklistItemId: string, isCompleted: boolean) => void;
    onNavigateToSpecialty: (id: string) => void;
    onNavigateToCollege: (id: string) => void;
    onNavigateToCalculator: () => void;
    onNavigateToCalendar: () => void;
    onNavigateToSpecialtiesList: () => void;
    onNavigateToCollegesList: () => void;
    onBack: () => void;
    onCompare: () => void;
    onNavigate: (view: View) => void;
    user: any;
    onNavigateToAuth: () => void;
    aggregatedScores: Record<string, number>;
    analysisCompleteness: number;
    userQuizResults: UserQuizResult[];
    allSpecialties: Specialty[];
    allColleges: College[];
    onNavigateToEvent: (id: string) => void;
}

const MyPlanScreen: React.FC<MyPlanScreenProps> = ({
    plan,
    onRemoveFromPlan,
    onUpdateChecklistItem,
    onNavigateToSpecialty,
    onNavigateToCollege,
    onNavigateToCalculator,
    onNavigateToCalendar,
    onNavigateToSpecialtiesList,
    onNavigateToCollegesList,
    onBack,
    onCompare,
    onNavigate,
    user,
    onNavigateToAuth,
    aggregatedScores,
    analysisCompleteness,
    userQuizResults,
    allSpecialties,
    allColleges,
    onNavigateToEvent
}) => {
    const [userScore, setUserScore] = useState<number | null>(null);
    const [likedSubjects, setLikedSubjects] = useState<string[]>([]);
    const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'offline'>('idle');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const [isCompareMode, setIsCompareMode] = useState(false);
    const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
    const [showCompareModal, setShowCompareModal] = useState(false);

    const [registeredEvents, setRegisteredEvents] = useState<CalendarEvent[]>([]);

    useEffect(() => {
        const storedScore = safeStorage.getRawItem('averageScore');
        if (storedScore) setUserScore(parseFloat(storedScore));
        const savedSubjects = safeStorage.getItem<any[]>('calculatorSubjects');
        if (savedSubjects) {
            try {
                setLikedSubjects(savedSubjects.filter(s => s.isFavorite).map(s => s.name));
            } catch (e) { console.error(e); }
        }
    }, []);

    useEffect(() => {
        const loadRegistered = async () => {
            if (user) {
                const ids = await api.getUserRegistrations();
                const allEvs = await api.getEvents();
                const matched = allEvs.filter(e => ids.includes(e.id));
                setRegisteredEvents(matched);
            }
        };
        loadRegistered();
    }, [user]);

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
            window.removeEventListener('offline', () => { });
            window.removeEventListener('online', () => { });
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const toggleCompareMode = () => {
        setIsCompareMode(!isCompareMode);
        setSelectedForCompare([]);
    };

    const toggleSelection = (id: string, type: 'specialty' | 'college') => {
        if (selectedForCompare.length > 0) {
            const firstId = selectedForCompare[0];
            const firstItem = plan.find(p => p.id === firstId);
            if (firstItem && firstItem.type !== type) {
                if (navigator.vibrate) navigator.vibrate(50);
                return;
            }
        }
        setSelectedForCompare(prev => {
            if (prev.includes(id)) return prev.filter(item => item !== id);
            if (prev.length >= 3) return prev;
            return [...prev, id];
        });
    };

    const menuItems = [
        { label: 'Мой План', icon: 'near_me', view: { name: 'myPlan' } as View },
        { label: 'Калькулятор', icon: 'calculate', view: { name: 'profile' } as View },
        { label: 'Настройки', icon: 'settings', view: { name: 'settings' } as View },
    ];

    const hasResults = aggregatedScores && Object.keys(aggregatedScores).length > 0;

    const klimovResult = useMemo(() => (userQuizResults || []).find(r =>
        r.quiz_title?.toLowerCase().includes('климов') ||
        r.quiz_id === 'ddo_test'
    ), [userQuizResults]);

    // PRE-CALCULATE MIN SCORES FOR EACH SPECIALTY TO AVOID O(N^2)
    const specialtyMinScores = useMemo(() => {
        const minScores = new Map<string, number>();
        allColleges.forEach(col => {
            (col.specialtyScores || []).forEach(ss => {
                if (ss.score > 0) {
                    const currentMin = minScores.get(ss.specialtyId);
                    if (!currentMin || ss.score < currentMin) {
                        minScores.set(ss.specialtyId, ss.score);
                    }
                }
            });
        });
        return minScores;
    }, [allColleges]);

    const passingPercent = useMemo(() => {
        if (!userScore || allSpecialties.length === 0) return 0;
        const passingCount = allSpecialties.filter(spec => {
            const minRequired = specialtyMinScores.get(spec.id) || spec.passingScore;
            return userScore >= minRequired;
        }).length;
        return Math.round((passingCount / allSpecialties.length) * 100);
    }, [userScore, allSpecialties, specialtyMinScores]);

    const activeCompareType = useMemo(() => {
        if (selectedForCompare.length === 0) return null;
        const first = plan.find(p => p.id === selectedForCompare[0]);
        return first?.type || null;
    }, [selectedForCompare, plan]);

    return (
        <div className="space-y-6 animate-fade-in pb-20 max-w-4xl mx-auto w-full px-2">
            <header className="pt-8 px-2 flex justify-between items-center relative">
                <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 block">Личный кабинет</span>
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                        Мой План
                    </h1>
                </div>
                <div className="flex gap-2 items-center">
                    <div className="w-11 h-11 flex items-center justify-center rounded-full bg-primary/5 dark:bg-white/5 border border-primary/10 dark:border-white/10 text-primary dark:text-white transition-all shadow-sm">
                        <span className={`material-symbols-outlined text-[24px] ${syncStatus === 'syncing' ? 'animate-pulse text-sky-500' : syncStatus === 'offline' ? 'text-red-500 opacity-50' : 'text-primary dark:text-white'}`}>
                            {syncStatus === 'offline' ? 'cloud_off' : 'cloud_queue'}
                        </span>
                    </div>
                    <button
                        onClick={() => onNavigate({ name: user ? 'profile' : 'auth' })}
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
                                        onClick={() => { onNavigate(item.view); setIsMenuOpen(false); }}
                                        className="w-full text-left px-5 py-3.5 flex items-center gap-4 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group"
                                    >
                                        <span className="material-symbols-outlined text-primary/40 group-hover:text-primary transition-colors">{item.icon}</span>
                                        <span className="font-bold text-sm">{item.label}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <AchievementsPanel onAction={(ach) => ach.targetView && onNavigate(ach.targetView)} />

            {/* --- НОВАЯ СЕКЦИЯ: ПРЕДСТОЯЩИЕ ВИЗИТЫ --- */}
            {registeredEvents.length > 0 && (
                <div className="space-y-3 px-2">
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="material-symbols-outlined text-emerald-500">confirmation_number</span>
                        Мои визиты ({registeredEvents.length})
                    </h3>
                    <div className="flex overflow-x-auto gap-4 pb-2 no-scrollbar snap-x">
                        {registeredEvents.map(event => (
                            <div
                                key={event.id}
                                onClick={() => onNavigateToEvent(event.id)}
                                className="min-w-[280px] bg-white dark:bg-slate-800 rounded-3xl border border-emerald-100 dark:border-emerald-900/30 overflow-hidden shadow-sm flex flex-col snap-center active:scale-[0.98] transition-transform"
                            >
                                <div className="h-24 relative">
                                    <SmartImage src={event.imageUrl || ''} alt="" className="w-full h-full" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                                    <div className="absolute bottom-2 left-3">
                                        <p className="text-[10px] font-black text-emerald-300 uppercase tracking-widest">
                                            {new Date(event.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}
                                        </p>
                                    </div>
                                </div>
                                <div className="p-4">
                                    <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">{event.title}</h4>
                                    <p className="text-[10px] text-slate-400 font-medium truncate uppercase mt-1">
                                        {allColleges.find(c => c.id === event.collegeId)?.name}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {hasResults ? (
                <div
                    className="bg-gradient-to-r from-violet-100 to-indigo-100 dark:from-violet-900/30 dark:to-indigo-900/30 border border-violet-200 dark:border-violet-800/30 rounded-[2rem] p-6 shadow-sm relative overflow-hidden group cursor-pointer active:scale-[0.98] transition-transform"
                    onClick={() => onNavigate({ name: 'quizResult', scores: aggregatedScores, quizType: 'classic' })}
                >
                    <div className="relative z-10 flex justify-between items-center">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-2xl">📊</span>
                                <h2 className="text-xl font-black text-violet-900 dark:text-white">Карта интересов</h2>
                            </div>
                            <p className="text-violet-700 dark:text-violet-200 text-sm font-medium mb-3">Профиль сформирован</p>
                            {analysisCompleteness !== undefined && (
                                <div className="inline-flex items-center bg-white/60 dark:bg-white/10 px-3 py-1.5 rounded-xl text-xs font-bold border border-white/20 backdrop-blur-sm text-violet-800 dark:text-violet-300">
                                    <span className="mr-1 opacity-70 uppercase tracking-wide text-[9px]">Точность</span>
                                    <span className="text-sm">{Math.round(analysisCompleteness)}%</span>
                                </div>
                            )}
                        </div>
                        <div className="bg-white/60 dark:bg-white/10 p-3 rounded-full backdrop-blur-md shadow-sm border border-white/40 dark:border-white/10 text-violet-600 dark:text-white">
                            <span className="material-symbols-outlined text-2xl">arrow_forward</span>
                        </div>
                    </div>
                    <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-violet-400/20 dark:bg-violet-500/20 rounded-full blur-3xl pointer-events-none"></div>
                </div>
            ) : (
                <div
                    className="bg-matte-peach border border-orange-100 dark:bg-orange-900/20 dark:border-orange-800/30 p-6 rounded-[2rem] relative overflow-hidden group cursor-pointer active:scale-[0.98] transition-transform"
                    onClick={() => onNavigate({ name: 'quiz' })}
                >
                    <div className="relative z-10">
                        <div className="size-10 rounded-xl bg-white/50 dark:bg-slate-700 flex items-center justify-center text-orange-600 mb-4 shadow-sm">
                            <span className="material-symbols-outlined text-xl">map</span>
                        </div>
                        <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-1">Карта интересов</h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 max-w-[200px]">
                            Пройди тест для рекомендаций
                        </p>
                        <div className="bg-white/60 dark:bg-slate-800 text-orange-700 dark:text-orange-300 px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-sm w-fit transition-transform active:scale-95">
                            Начать тест
                            <span className="material-symbols-outlined text-sm">arrow_forward</span>
                        </div>
                    </div>
                    <span className="material-symbols-outlined absolute -bottom-6 -right-6 text-[120px] text-orange-400/20 dark:text-orange-500/10 select-none">psychology_alt</span>
                </div>
            )}

            {klimovResult && (
                <div
                    onClick={() => onNavigate({
                        name: 'quizResult',
                        scores: klimovResult.scores,
                        quizType: 'klimov',
                        quizTitle: klimovResult.quiz_title,
                        quizId: klimovResult.quiz_id
                    })}
                    className="bg-matte-lavender border border-purple-100 dark:bg-purple-900/20 dark:border-purple-800/30 p-5 rounded-[2rem] shadow-sm flex items-center gap-4 animate-fade-in-up cursor-pointer active:scale-[0.98] transition-transform hover:shadow-md group"
                >
                    <div className="w-12 h-12 bg-white/50 dark:bg-purple-900/30 rounded-2xl flex items-center justify-center text-2xl shadow-sm group-hover:scale-110 transition-transform">🧠</div>
                    <div className="flex-1">
                        <span className="text-[10px] font-bold text-purple-400 dark:text-purple-300 uppercase tracking-widest">Твой Психотип</span>
                        <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                            {DDO_TITLES[klimovResult.top_category] || 'Не определен'}
                        </h3>
                    </div>
                    <div className="text-purple-400 opacity-40 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
                        <span className="material-symbols-outlined">arrow_forward</span>
                    </div>
                </div>
            )}

            <div
                className="bg-matte-mint border border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800/30 p-6 rounded-[2rem] shadow-sm cursor-pointer active:scale-[0.98] transition-all relative overflow-hidden"
                onClick={onNavigateToCalculator}
            >
                <div className="flex justify-between items-start mb-4 relative z-10">
                    <h3 className="font-bold text-slate-900 dark:text-white text-lg">Мой средний балл</h3>
                    {!userScore && <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">Рассчитать <span className="material-symbols-outlined text-sm">arrow_forward</span></span>}
                </div>
                {userScore ? (
                    <div className="relative z-10">
                        <div className="flex items-center gap-6 mb-4">
                            <div className="relative size-24 flex-shrink-0">
                                <svg className="size-full -rotate-90" viewBox="0 0 36 36">
                                    <path className="text-emerald-100 dark:text-emerald-800/30" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3"></path>
                                    <path className="text-emerald-500 transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(16,185,129,0.5)]" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${passingPercent}, 100`} strokeLinecap="round" strokeWidth="3"></path>
                                </svg>
                                <div className="absolute inset-0 flex items-center justify-center flex-col">
                                    <span className="text-xl font-black text-slate-900 dark:text-white leading-none">{userScore}</span>
                                </div>
                            </div>
                            <div className="flex flex-col gap-1">
                                <div className="text-sm text-slate-600 dark:text-slate-300 font-medium leading-tight">
                                    Вам доступно <br />
                                    <span className="text-emerald-600 font-black text-lg">{passingPercent}%</span> <span className="text-slate-400">специальностей</span>
                                </div>
                            </div>
                        </div>
                        {likedSubjects.length > 0 && (
                            <div className="pt-3 border-t border-emerald-200/50 dark:border-white/5">
                                <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Любимые предметы</p>
                                <div className="flex flex-wrap gap-2">
                                    {likedSubjects.slice(0, 3).map(subj => (
                                        <span key={subj} className="text-[10px] bg-white/50 dark:bg-white/5 text-emerald-700 dark:text-emerald-300 px-2 py-1 rounded-lg font-bold flex items-center gap-1">
                                            ❤️ {subj}
                                        </span>
                                    ))}
                                    {likedSubjects.length > 3 && (
                                        <span className="text-[10px] text-slate-400 self-center font-bold">+{likedSubjects.length - 3} еще</span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-4 relative z-10">
                        <div className="size-14 rounded-2xl bg-white/50 dark:bg-emerald-800/30 flex items-center justify-center text-3xl shadow-sm">
                            🧮
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 font-medium leading-snug">
                            Укажите оценки, чтобы увидеть шансы на поступление
                        </p>
                    </div>
                )}
            </div>

            {plan.length > 0 && (
                <div className="space-y-3">
                    <div className={`p-4 rounded-2xl border transition-all duration-300 ${isCompareMode ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-500/50' : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-white/5'}`}>
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isCompareMode ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}`}>
                                    <span className="material-symbols-outlined">balance</span>
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800 dark:text-white text-sm">Режим сравнения</h3>
                                    {isCompareMode ? (
                                        <div className="flex flex-col">
                                            <p className="text-xs text-indigo-500 dark:text-indigo-400 font-medium">Выбрано: {selectedForCompare.length} / 3</p>
                                            {activeCompareType && (
                                                <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                                                    Только: {activeCompareType === 'specialty' ? 'Специальности' : 'Колледжи'}
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-400">Выберите до 3 вариантов одного типа</p>
                                    )}
                                </div>
                            </div>
                            {isCompareMode ? (
                                <div className="flex gap-2">
                                    <button
                                        onClick={toggleCompareMode}
                                        className="px-4 py-2 bg-white dark:bg-slate-700 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors"
                                    >
                                        Отмена
                                    </button>
                                    <button
                                        onClick={() => { onCompare(); setShowCompareModal(true); }}
                                        disabled={selectedForCompare.length < 2}
                                        className="px-4 py-2 bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none disabled:opacity-50 disabled:shadow-none hover:bg-indigo-600 transition-colors"
                                    >
                                        Сравнить
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={toggleCompareMode}
                                    className="px-5 py-2.5 bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors border border-slate-200 dark:border-white/5"
                                >
                                    Выбрать
                                </button>
                            )}
                        </div>
                    </div>
                    {!isCompareMode && (
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={onNavigateToSpecialtiesList}
                                className="flex items-center justify-center gap-2 p-3 bg-matte-rose dark:bg-rose-900/20 border border-pink-100 dark:border-white/5 rounded-2xl shadow-sm active:scale-95 transition-all group"
                            >
                                <div className="w-6 h-6 rounded-full bg-white/50 dark:bg-white/10 flex items-center justify-center text-pink-600">
                                    <span className="material-symbols-outlined text-sm font-bold">add</span>
                                </div>
                                <span className="text-xs font-bold text-slate-800 dark:text-white group-hover:text-pink-600 transition-colors">Специальность</span>
                            </button>
                            <button
                                onClick={onNavigateToCollegesList}
                                className="flex items-center justify-center gap-2 p-3 bg-matte-indigo dark:bg-indigo-900/20 border border-indigo-100 dark:border-white/5 rounded-2xl shadow-sm active:scale-95 transition-all group"
                            >
                                <div className="w-6 h-6 rounded-full bg-white/50 dark:bg-white/10 flex items-center justify-center text-indigo-600">
                                    <span className="material-symbols-outlined text-sm font-bold">add</span>
                                </div>
                                <span className="text-xs font-bold text-slate-800 dark:text-white group-hover:text-indigo-600 transition-colors">Колледж</span>
                            </button>
                        </div>
                    )}
                </div>
            )}

            {showCompareModal && (
                <ComparisonModal
                    selectedIds={selectedForCompare}
                    plan={plan}
                    onClose={() => setShowCompareModal(false)}
                    allSpecialties={allSpecialties}
                    allColleges={allColleges}
                />
            )}

            <div className="space-y-4 pt-2">
                <div className="flex justify-between items-center px-2">
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Избранное ({plan.length})</h3>
                    {plan.length > 0 && !isCompareMode && (
                        <div className="flex gap-2">
                            <button onClick={onNavigateToCollegesList} className="text-xs font-bold text-indigo-500 hover:text-indigo-600 transition-colors">См. все</button>
                        </div>
                    )}
                </div>
                <div className="grid grid-cols-1 gap-4">
                    {plan.length > 0 ? plan.map(item => {
                        const data = item.type === 'specialty'
                            ? allSpecialties.find(s => s.id === item.id)
                            : allColleges.find(c => c.id === item.id);

                        if (!data) return null;

                        const title = 'title' in data ? data.title : data.name;
                        const logo = 'logoUrl' in data ? data.logoUrl : data.imageUrl;
                        const subTitle = item.type === 'specialty' ? 'Специальность' : ('city' in data ? data.city : 'Колледж');
                        const isSelected = selectedForCompare.includes(item.id);
                        const isDisabled = isCompareMode && activeCompareType && activeCompareType !== item.type;
                        const logoBg = item.type === 'specialty' ? 'bg-matte-rose dark:bg-rose-900/30' : 'bg-matte-indigo dark:bg-indigo-900/30';

                        let itemThreshold = data.passingScore;
                        if (item.type === 'specialty') {
                            itemThreshold = specialtyMinScores.get(item.id) || data.passingScore;
                        } else {
                            const colData = data as College;
                            const colScores = (colData.specialtyScores || []).map(s => s.score).filter(s => s > 0);
                            if (colScores.length > 0) itemThreshold = Math.min(...colScores);
                        }

                        return (
                            <div
                                key={item.id}
                                onClick={() => {
                                    if (isDisabled) return;
                                    if (isCompareMode) toggleSelection(item.id, item.type);
                                    else if (item.type === 'specialty') onNavigateToSpecialty(item.id);
                                    else onNavigateToCollege(item.id);
                                }}
                                className={`bg-white dark:bg-slate-800 border p-5 rounded-[2rem] shadow-sm transition-all relative overflow-hidden group
                                    ${isCompareMode
                                        ? (isSelected
                                            ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/10 dark:bg-indigo-900/20'
                                            : isDisabled
                                                ? 'opacity-40 grayscale cursor-not-allowed border-slate-100 dark:border-white/5'
                                                : 'border-slate-200 dark:border-white/10 opacity-80 cursor-pointer')
                                        : 'border-slate-200 dark:border-white/5 hover:shadow-md cursor-pointer'
                                    }
                                `}
                            >
                                <div className="flex gap-4 items-start mb-4">
                                    {isCompareMode && (
                                        <div className={`mt-2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? 'bg-indigo-500 border-indigo-500' : 'border-slate-300 bg-white'}`}>
                                            {isSelected && <span className="material-symbols-outlined text-white text-sm font-bold">check</span>}
                                        </div>
                                    )}
                                    <div className={`size-14 rounded-2xl ${logoBg} border border-white/20 dark:border-white/5 flex-shrink-0 overflow-hidden shadow-sm p-1`}>
                                        <img src={logo} className="w-full h-full object-cover rounded-xl" alt="" />
                                    </div>
                                    <div className="flex-1 min-w-0 pt-1">
                                        <h3 className="text-base font-bold text-slate-800 dark:text-white leading-tight mb-1">{title}</h3>
                                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">{subTitle}</p>
                                    </div>
                                    {!isCompareMode && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onRemoveFromPlan(item.id); }}
                                            className="text-pink-300 hover:text-pink-500 hover:scale-110 transition-all p-2"
                                        >
                                            <span className="material-symbols-outlined fill-1">favorite</span>
                                        </button>
                                    )}
                                </div>
                                {userScore && <AdmissionChanceIndicator userScore={userScore} passingScore={itemThreshold} />}
                                {!isCompareMode && (
                                    <ChecklistView
                                        items={item.checklist}
                                        onItemToggle={(checkId, val) => {
                                            onUpdateChecklistItem(item.id, checkId, val);
                                        }}
                                    />
                                )}
                            </div>
                        );
                    }) : (
                        <div className="flex flex-col items-center justify-center py-10">
                            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-3xl flex items-center justify-center mb-4 shadow-sm border border-slate-100 dark:border-white/5">
                                <span className="material-symbols-outlined text-4xl text-slate-300 dark:text-slate-500">assignment</span>
                            </div>
                            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">План пуст</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-[250px] mb-8 font-medium leading-relaxed">
                                Добавляй специальности и колледжи, чтобы отслеживать прогресс поступления.
                            </p>
                            <div className="w-full space-y-3">
                                <button
                                    onClick={onNavigateToSpecialtiesList}
                                    className="w-full py-4 bg-matte-rose dark:bg-rose-900/20 text-slate-900 dark:text-white font-bold rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-pink-100 dark:shadow-none active:scale-[0.98] transition-transform"
                                >
                                    <span className="material-symbols-outlined text-xl text-pink-500">search</span>
                                    Найти специальность
                                </button>
                                <button
                                    onClick={onNavigateToCollegesList}
                                    className="w-full py-4 bg-matte-indigo dark:bg-indigo-900/20 border border-indigo-100 dark:border-white/10 text-slate-700 dark:text-white font-bold rounded-2xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                                >
                                    <span className="material-symbols-outlined text-xl text-indigo-500">add</span>
                                    Выбрать колледж
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MyPlanScreen;
