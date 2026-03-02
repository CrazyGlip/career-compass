
import React, { useMemo, useEffect, useState } from 'react';
import type { QuizScores, QuizScoresSwipe, QuizScoresBattle, View, UserQuizResult, Tag, DBQuiz } from '../types';
import { api } from '../services/api';

// --- KLIMOV (DDO) CONSTANTS ---
const DDO_CATEGORIES: Record<string, { title: string, icon: string, color: string, bg: string, keywords: string[], description: string, fullDesc: string }> = {
    'nature': { title: 'Человек — Природа', icon: '🌿', color: 'text-emerald-600', bg: 'bg-emerald-100', keywords: ['природа'], description: 'Изучение, уход и работа с живыми организмами.', fullDesc: 'Работа с объектами живой природы: агроном, фермер, кинолог, ветеринар, эколог.' },
    'tech': { title: 'Человек — Техника', icon: '⚙️', color: 'text-indigo-600', bg: 'bg-indigo-100', keywords: ['техника'], description: 'Создание, ремонт и управление техническими системами.', fullDesc: 'Взаимодействие с техническими объектами: инженер, механик, водитель, сварщик, электрик.' },
    'communication': { title: 'Человек — Человек', icon: '🤝', color: 'text-rose-600', bg: 'bg-rose-100', keywords: ['люди'], description: 'Взаимодействие, воспитание, управление, обслуживание.', fullDesc: 'Профессии, связанные с обучением, лечением, обслуживанием: врач, учитель, менеджер.' },
    'sign': { title: 'Человек — Знак', icon: '🔢', color: 'text-sky-600', bg: 'bg-sky-100', keywords: ['цифры'], description: 'Цифры, коды, формулы, тексты и базы данных.', fullDesc: 'Работа со знаковой информацией: программист, экономист, бухгалтер, аналитик.' },
    'art': { title: 'Человек — Образ', icon: '🎨', color: 'text-purple-600', bg: 'bg-purple-100', keywords: ['искусство'], description: 'Искусство, дизайн, творчество и самовыражение.', fullDesc: 'Создание художественных образов: дизайнер, художник, музыкант, актер, архитектор.' }
};

// --- ARCHETYPES & MAPPINGS (SYSTEM SLUGS) ---
const ARCHETYPE_CONTENT: Record<string, { title: string, desc: string, color: string, border: string }> = {
    'Техника и Производство': { title: 'Технарь', desc: 'Вам нравится разбираться в устройстве сложных систем.', color: 'bg-matte-indigo', border: 'border-indigo-100' },
    'IT и Цифра': { title: 'Цифровой гений', desc: 'Мир кодов и алгоритмов — ваша стихия.', color: 'bg-matte-blue', border: 'border-blue-100' },
    'Педагогика и Общество': { title: 'Лидер', desc: 'Ваша сила в общении и управлении людьми.', color: 'bg-matte-rose', border: 'border-pink-100' },
    'Искусство и Культура': { title: 'Творец', desc: 'Ваше призвание — создавать красоту.', color: 'bg-matte-lavender', border: 'border-purple-100' },
    'Природа и Агро': { title: 'Натуралист', desc: 'Вам близка природа и забота о живом.', color: 'bg-matte-teal', border: 'border-teal-100' },
    'Строительство и Среда': { title: 'Созидатель', desc: 'Вам нравится строить и создавать среду.', color: 'bg-matte-butter', border: 'border-yellow-100' },
    'Медицина и Здоровье': { title: 'Целитель', desc: 'Ваша миссия — помогать людям и спасать жизни.', color: 'bg-matte-mint', border: 'border-emerald-100' },
    'Сервис и Туризм': { title: 'Мастер сервиса', desc: 'Забота о комфорте других — ваш талант.', color: 'bg-matte-peach', border: 'border-orange-100' },
};

const SUBJECT_MAPPING: Record<string, string[]> = {
    'Техника и Производство': ['Физика', 'Труд', 'Математика'],
    'IT и Цифра': ['Информатика', 'Алгебра', 'Английский'],
    'Педагогика и Общество': ['Обществознание', 'История', 'Русский язык'],
    'Искусство и Культура': ['МХК', 'Литература', 'История'],
    'Медицина и Здоровье': ['Химия', 'Биология', 'Русский язык'],
    'Природа и Агро': ['Биология', 'География', 'Химия'],
    'Строительство и Среда': ['Черчение', 'Физика', 'Геометрия'],
    'Сервис и Туризм': ['Английский', 'Обществознание', 'География']
};

const AnalysisAccuracy: React.FC<any> = ({ completeness, hasGrades, hasProf, hasCollege, passedQuizzesCount, totalQuizzes, onNavigate }) => {
    const items = [
        { 
            label: '❤️ Предметы', 
            done: hasGrades, 
            view: { name: 'profile' },
            action: 'Выбрать >'
        },
        { 
            label: `📝 Тесты (${passedQuizzesCount}/${totalQuizzes})`, 
            done: passedQuizzesCount >= totalQuizzes, 
            view: { name: 'quiz' },
            action: 'Пройти >'
        },
        { 
            label: '⭐ Профессии', 
            done: hasProf, 
            view: { name: 'specialties' },
            action: 'Подобрать >'
        },
        { 
            label: '🏛️ Колледжи', 
            done: hasCollege, 
            view: { name: 'colleges' },
            action: 'Подобрать >'
        },
    ];
    return (
        <div className="bg-white dark:bg-slate-800 rounded-[2rem] p-6 shadow-sm border border-slate-100 dark:border-white/5 relative overflow-hidden">
            <div className="flex justify-between items-center mb-4 relative z-10">
                <h3 className="text-slate-800 dark:text-white font-black text-lg flex items-center gap-2">🎯 Точность анализа</h3>
                <span className={`text-3xl font-black ${completeness >= 80 ? 'text-emerald-500' : completeness >= 50 ? 'text-amber-500' : 'text-slate-400'}`}>{Math.round(completeness)}%</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-900 h-2 rounded-full mb-6 relative z-10 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-1000 ${completeness >= 80 ? 'bg-emerald-500' : 'bg-amber-400'}`} style={{ width: `${completeness}%` }} />
            </div>
            <div className="grid grid-cols-2 gap-3 relative z-10">
                {items.map((item, idx) => (
                    <button key={idx} onClick={() => onNavigate(item.view)} className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all active:scale-95 ${item.done ? 'bg-matte-mint border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-500/30' : 'bg-slate-50 border-slate-100 dark:bg-white/5 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10'}`}>
                        <span className={`text-[10px] font-black uppercase tracking-wider mb-1 ${item.done ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}`}>{item.label}</span>
                        <p className={`text-[10px] font-bold ${item.done ? 'text-emerald-600/60 dark:text-emerald-500/50' : 'text-sky-500 underline'}`}>{item.done ? 'Готово' : item.action}</p>
                    </button>
                ))}
            </div>
        </div>
    );
};

const ProgressBar: React.FC<{ label: string, percent: number, colorClass: string }> = ({ label, percent, colorClass }) => (
    <div className="mb-4">
        <div className="flex justify-between mb-1.5">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{label}</span>
            <span className="text-xs font-black text-slate-400">{Math.round(percent)}%</span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-200/50 dark:border-white/5">
            <div className={`h-full rounded-full ${colorClass} transition-all duration-1000 ease-out`} style={{ width: `${percent}%` }}></div>
        </div>
    </div>
);

const QuizResultView: React.FC<any> = ({ scores, quizType, aggregatedScores, onNavigate, analysisCompleteness, hasFavorites, hasLikedSpecialty, hasLikedCollege, userQuizResults = [], onBack }) => {
    const [allTags, setAllTags] = useState<Tag[]>([]);
    const [allQuizzes, setAllQuizzes] = useState<DBQuiz[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            const [tags, quizzes] = await Promise.all([api.getGlobalTags(), api.getQuizzes()]);
            setAllTags(tags);
            setAllQuizzes(quizzes);
            setLoading(false);
        };
        load();
    }, []);

    const passedQuizzesCount = useMemo(() => new Set(userQuizResults.map((r: any) => r.quiz_id)).size, [userQuizResults]);

    const resultData = useMemo(() => {
        if (loading || allTags.length === 0) return [];
        const processed: Record<string, number> = {};
        const source = aggregatedScores || scores;

        Object.entries(source).forEach(([key, value]) => {
            const tag = allTags.find(t => t.id === key || t.name === key);
            if (!tag) return;
            processed[tag.name] = (processed[tag.name] || 0) + (value as number);
        });

        const maxVal = Math.max(...Object.values(processed), 1);
        return Object.entries(processed).map(([name, score]) => {
            const tagInfo = allTags.find(t => t.name === name);
            return {
                id: tagInfo?.id || name,
                name: name,
                category: tagInfo?.category || 'domain',
                score,
                percent: (score / maxVal) * 100
            };
        }).sort((a, b) => b.score - a.score);
    }, [scores, aggregatedScores, allTags, loading]);

    if (loading) return <div className="p-10 text-center"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-sky-500 mx-auto"></div></div>;

    if (quizType === 'klimov') {
        const ddoProcessed = Object.keys(DDO_CATEGORIES).map(k => ({ id: k, name: DDO_CATEGORIES[k].title, score: (scores as any)[k] || 0 })).sort((a,b) => b.score - a.score);
        return (
            <div className="animate-fade-in pb-10 space-y-6">
                <div className="text-center pt-6 mb-8">
                    <p className="text-slate-400 text-xs font-black uppercase tracking-[0.3em] mb-2">ВАШ ПСИХОТИП</p>
                    <h2 className="text-4xl font-black text-slate-800 dark:text-white leading-tight">{DDO_CATEGORIES[ddoProcessed[0]?.id]?.title || 'Не определен'}</h2>
                </div>
                <div className="space-y-3">{ddoProcessed.map(item => <DdoAccordion key={item.id} categoryKey={item.id} score={item.score} maxScore={10} />)}</div>
                <button onClick={() => onNavigate({ name: 'myPlan' })} className="w-full py-5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-2xl font-bold shadow-sm border border-slate-200 dark:border-white/10 active:scale-95 transition-transform">Вернуться к плану</button>
            </div>
        );
    }

    const topResult = resultData[0];
    const archetype = ARCHETYPE_CONTENT[topResult?.name] || { title: topResult?.name || 'Исследователь', desc: 'У вас разносторонние интересы.', color: 'bg-slate-100', border: 'border-slate-200' };
    
    const topDomains = resultData.filter(r => r.category === 'domain').slice(0, 3);
    const topAttributes = resultData.filter(r => r.category === 'attribute').slice(0, 4);
    const recommendedSubjects = Array.from(new Set(topDomains.flatMap(d => SUBJECT_MAPPING[d.name] || []))).slice(0, 4);
    const recommendedSkills = topAttributes.map(a => a.name);

    return (
        <div className="animate-fade-in pb-10 space-y-6">
            <div className="text-center pt-6 mb-4">
                <p className="text-slate-400 text-xs font-black uppercase tracking-[0.3em] mb-2">МОЯ КАРТА ИНТЕРЕСОВ</p>
                <div className={`inline-block px-6 py-2 rounded-2xl ${archetype.color} border-2 ${archetype.border} mb-3`}>
                    <h2 className="text-3xl font-black text-slate-800 leading-tight">{archetype.title}</h2>
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-sm max-w-xs mx-auto font-medium">{archetype.desc}</p>
            </div>

            <AnalysisAccuracy 
                completeness={analysisCompleteness || 0} 
                hasGrades={hasFavorites} 
                hasProf={hasLikedSpecialty} 
                hasCollege={hasLikedCollege} 
                passedQuizzesCount={passedQuizzesCount} 
                totalQuizzes={allQuizzes.length} 
                onNavigate={onNavigate} 
            />

            <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] p-8 shadow-sm border border-slate-100 dark:border-white/5">
                <h3 className="font-black text-lg mb-6 text-slate-800 dark:text-white flex items-center gap-2 uppercase tracking-tighter">📊 Твой Профиль</h3>
                {resultData.filter(r => r.percent > 5).slice(0, 5).map(item => {
                     const mapping = ARCHETYPE_CONTENT[item.name] || { color: 'bg-slate-400' };
                     const colorClass = mapping.color.replace('bg-', 'bg-');
                     return <ProgressBar key={item.id} label={item.name} percent={item.percent} colorClass={colorClass} />;
                })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-matte-lavender border border-purple-100 dark:bg-purple-900/10 dark:border-purple-800/30 rounded-[2rem] p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="text-2xl">💪</span>
                        <h4 className="font-black text-slate-800 dark:text-white uppercase text-sm tracking-tight">Навыки</h4>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {recommendedSkills.length > 0 ? recommendedSkills.map(s => (
                            <span key={s} className="text-xs font-bold px-3 py-1.5 bg-white/60 dark:bg-white/5 text-purple-700 dark:text-purple-300 rounded-xl border border-white/20">
                                {s}
                            </span>
                        )) : <span className="text-xs text-slate-400 italic">Пройдите больше тестов</span>}
                    </div>
                </div>
                <div className="bg-matte-mint border border-emerald-100 dark:bg-emerald-900/10 dark:border-emerald-800/30 rounded-[2rem] p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="text-2xl">📚</span>
                        <h4 className="font-black text-slate-800 dark:text-white uppercase text-sm tracking-tight">Предметы ОГЭ</h4>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {recommendedSubjects.length > 0 ? recommendedSubjects.map(s => (
                            <span key={s} className="text-xs font-bold px-3 py-1.5 bg-white/60 dark:bg-white/5 text-emerald-700 dark:text-emerald-300 rounded-xl border border-white/20">
                                {s}
                            </span>
                        )) : <span className="text-xs text-slate-400 italic">Анализируем интересы...</span>}
                    </div>
                </div>
            </div>

            <button onClick={onBack} className="w-full py-5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-colors">Вернуться в Мой План</button>
        </div>
    );
};

const DdoAccordion: React.FC<any> = ({ categoryKey, score, maxScore }) => {
    const [isOpen, setIsOpen] = useState(false);
    const cat = DDO_CATEGORIES[categoryKey];
    if (!cat) return null;
    const percent = Math.min(100, Math.round((score / maxScore) * 100));
    return (
        <div className={`mb-3 bg-white dark:bg-slate-800 rounded-[2rem] overflow-hidden shadow-sm border ${isOpen ? 'border-slate-300 dark:border-white/20' : 'border-slate-100 dark:border-white/5'}`}>
            <div onClick={() => setIsOpen(!isOpen)} className="p-5 cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4">
                        <div className={`text-2xl w-12 h-12 flex items-center justify-center rounded-2xl ${cat.bg} shadow-sm`}>{cat.icon}</div>
                        <h4 className="font-black text-slate-800 dark:text-white text-lg tracking-tight">{cat.title}</h4>
                    </div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white pr-2">{score}</div>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-900 rounded-full h-2.5 overflow-hidden">
                    <div className={`h-full transition-all duration-700 ${score >= 7 ? 'bg-fuchsia-500' : score >= 4 ? 'bg-amber-400' : 'bg-slate-300'}`} style={{ width: `${percent}%` }} />
                </div>
            </div>
            {isOpen && <div className="bg-slate-50 dark:bg-slate-900/50 p-6 border-t border-slate-100 dark:border-white/5 animate-fade-in-down"><p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium italic">«{cat.fullDesc}»</p></div>}
        </div>
    );
};

export default QuizResultView;
