
import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { CalendarEvent, College, View, PlanItem } from '../types';
import { api } from '../services/api';
import { safeStorage } from '../services/safeStorage';
import SmartImage from './SmartImage';
import { showToast } from './ToastManager';

const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
    <button onClick={onClick} className="flex items-center space-x-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group mb-6">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
        </svg>
        <span className="font-bold tracking-tight">Назад</span>
    </button>
);

const FullCalendarGrid: React.FC<{
    selectedDate: Date;
    onSelect: (d: Date) => void;
    events: CalendarEvent[];
    onClose: () => void;
}> = ({ selectedDate, onSelect, events, onClose }) => {
    const [viewDate, setViewDate] = useState(new Date(selectedDate));

    const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
    const firstDayIndex = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay();
    const adjustedFirstDay = firstDayIndex === 0 ? 6 : firstDayIndex - 1; // Mon-Sun

    const prevMonthDays = new Date(viewDate.getFullYear(), viewDate.getMonth(), 0).getDate();

    const days = useMemo(() => {
        const arr = [];
        // Prev month padding
        for (let i = adjustedFirstDay - 1; i >= 0; i--) {
            arr.push({ d: prevMonthDays - i, m: -1 });
        }
        // Current month
        for (let i = 1; i <= daysInMonth; i++) {
            arr.push({ d: i, m: 0 });
        }
        // Next month padding
        const total = 42;
        const remaining = total - arr.length;
        for (let i = 1; i <= remaining; i++) {
            arr.push({ d: i, m: 1 });
        }
        return arr;
    }, [viewDate, daysInMonth, adjustedFirstDay, prevMonthDays]);

    const changeMonth = (offset: number) => {
        const next = new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1);
        setViewDate(next);
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
            <div className="bg-white dark:bg-slate-800 w-full max-w-sm rounded-[2.5rem] shadow-2xl border border-white/10 overflow-hidden">
                <div className="p-6 border-b border-slate-100 dark:border-white/5 flex justify-between items-center bg-matte-indigo dark:bg-indigo-900/20">
                    <button onClick={() => changeMonth(-1)} className="p-2 bg-white rounded-xl shadow-sm"><span className="material-symbols-outlined">chevron_left</span></button>
                    <h3 className="font-black text-slate-800 dark:text-white uppercase tracking-widest text-sm">
                        {viewDate.toLocaleString('ru-RU', { month: 'long', year: 'numeric' })}
                    </h3>
                    <button onClick={() => changeMonth(1)} className="p-2 bg-white rounded-xl shadow-sm"><span className="material-symbols-outlined">chevron_right</span></button>
                </div>
                <div className="p-4">
                    <div className="grid grid-cols-7 mb-2">
                        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(d => (
                            <div key={d} className="text-[10px] font-black text-slate-400 text-center uppercase py-2">{d}</div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                        {days.map((item, idx) => {
                            const isCurrent = item.m === 0;
                            const dObj = new Date(viewDate.getFullYear(), viewDate.getMonth() + item.m, item.d);
                            const isSelected = dObj.toDateString() === selectedDate.toDateString();
                            const hasEvents = events.some(e => new Date(e.date).toDateString() === dObj.toDateString());

                            return (
                                <button
                                    key={idx}
                                    onClick={() => { onSelect(dObj); onClose(); }}
                                    className={`aspect-square rounded-xl flex flex-col items-center justify-center relative transition-all
                                        ${!isCurrent ? 'opacity-20 grayscale' : 'opacity-100'}
                                        ${isSelected ? 'bg-indigo-600 text-white scale-110 shadow-lg z-10' : 'hover:bg-slate-100 dark:hover:bg-white/5'}
                                    `}
                                >
                                    <span className="text-xs font-bold">{item.d}</span>
                                    {hasEvents && !isSelected && <div className="absolute bottom-1.5 w-1 h-1 rounded-full bg-indigo-400" />}
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-900/40">
                    <button onClick={onClose} className="w-full py-3 bg-white dark:bg-slate-700 text-slate-600 dark:text-white font-bold rounded-2xl border border-slate-200 shadow-sm active:scale-95 transition-all">Закрыть</button>
                </div>
            </div>
        </div>
    );
};

const AfishaCard: React.FC<{
    event: CalendarEvent;
    onNavigate: () => void;
    isFavorite: boolean;
}> = ({ event, onNavigate, isFavorite }) => {
    const [isReminding, setIsReminding] = useState(() => {
        const saved = safeStorage.getRawItem(`remind_${event.id}`);
        return saved === 'true' || isFavorite;
    });

    const toggleReminder = (e: React.MouseEvent) => {
        e.stopPropagation();
        const next = !isReminding;
        setIsReminding(next);
        safeStorage.setRawItem(`remind_${event.id}`, String(next));
        showToast(next ? 'Уведомление запланировано' : 'Уведомление отменено', 'info');
    };

    const date = new Date(event.date);
    const isToday = new Date().toDateString() === date.toDateString();

    return (
        <div
            onClick={onNavigate}
            className="group relative bg-white dark:bg-slate-800 rounded-[2.5rem] border border-slate-200 dark:border-white/5 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 active:scale-[0.98] cursor-pointer"
        >
            <div className="relative h-72 overflow-hidden">
                <SmartImage src={event.imageUrl || ''} alt={event.title} className="w-full h-full group-hover:scale-110 transition-transform duration-1000" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>

                <div className="absolute top-4 left-4 flex gap-2 items-center">
                    <div className="bg-white/20 backdrop-blur-xl border border-white/30 px-4 py-2 rounded-2xl text-white shadow-lg">
                        <span className="text-xl font-black">{date.getDate()}</span>
                        <span className="ml-1 text-[10px] font-black uppercase tracking-widest">{date.toLocaleString('ru-RU', { month: 'short' })}</span>
                    </div>
                    {event.isUrgent && (
                        <div className="bg-rose-500 text-white px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] shadow-lg animate-pulse">
                            Общее
                        </div>
                    )}
                </div>

                <button
                    onClick={toggleReminder}
                    className={`absolute top-4 right-4 p-3 rounded-2xl backdrop-blur-xl border transition-all duration-300 z-20 ${isReminding ? 'bg-amber-400 border-amber-300 text-slate-900 scale-110' : 'bg-black/30 border-white/20 text-white hover:bg-black/50'}`}
                >
                    <span className="material-symbols-outlined text-[24px]">{isReminding ? 'notifications_active' : 'notifications'}</span>
                </button>

                <div className="absolute bottom-6 left-6 right-6">
                    <div className="flex items-center gap-2 mb-2 text-sky-300 font-black text-[10px] uppercase tracking-[0.3em]">
                        <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]"></span>
                        {event.type === 'openDay' ? 'День открытых дверей' : event.type === 'masterClass' ? 'Мастер-класс' : 'Мероприятие'}
                    </div>
                    <h3 className="text-2xl font-black text-white leading-tight drop-shadow-lg mb-1">{event.title}</h3>
                    <div className="flex items-center gap-2 text-white/70 text-xs font-bold">
                        <span className="material-symbols-outlined text-sm">schedule</span>
                        {date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                        <span className="mx-1">•</span>
                        <span className="material-symbols-outlined text-sm">location_on</span>
                        {event.location}
                    </div>
                </div>
            </div>

            <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                    <div className="size-10 rounded-full bg-slate-100 dark:bg-slate-700 p-1 flex-shrink-0 border border-slate-200 dark:border-white/5 overflow-hidden">
                        <img src={event.collegeLogoUrl} className="w-full h-full object-contain" alt="" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate uppercase tracking-tighter">{event.collegeName}</p>
                    </div>
                    <div className="bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-xl text-indigo-600 dark:text-indigo-300 font-black text-[10px] uppercase tracking-widest">
                        Присоединиться
                    </div>
                </div>

                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed line-clamp-3 italic bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-white/5">
                    «{event.description}»
                </p>
            </div>
            {isToday && (
                <div className="absolute top-0 right-0 p-2 z-10">
                    <div className="bg-emerald-500 text-white text-[8px] font-black uppercase tracking-tighter px-2 py-1 rounded-bl-xl shadow-lg animate-pulse">Прямо сейчас</div>
                </div>
            )}
        </div>
    );
};

const CalendarScreen: React.FC<{
    onBack: () => void;
    onNavigateToCollege: (id: string) => void;
    onNavigateToEvent: (id: string) => void;
}> = ({ onBack, onNavigateToCollege, onNavigateToEvent }) => {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [colleges, setColleges] = useState<College[]>([]);
    const [loading, setLoading] = useState(true);
    const [plan, setPlan] = useState<PlanItem[]>([]);
    const [showFullGrid, setShowFullGrid] = useState(false);

    const load = async () => {
        setLoading(true);
        const [evs, cols] = await Promise.all([api.getEvents(), api.getColleges()]);

        const enhanced = evs.map(e => {
            const c = cols.find(col => col.id === e.collegeId);
            return { ...e, collegeName: c?.name, collegeLogoUrl: c?.logoUrl };
        });

        setEvents(enhanced);
        setColleges(cols);

        const savedPlan = safeStorage.getItem<PlanItem[]>('career_plan');
        if (savedPlan) setPlan(savedPlan);

        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const filteredEvents = useMemo(() => {
        return events
            .filter(e => new Date(e.date).toDateString() === selectedDate.toDateString())
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [events, selectedDate]);

    // Strip Dates (compact top nav)
    const stripDays = useMemo(() => {
        const arr = [];
        const start = new Date(selectedDate);
        start.setDate(start.getDate() - 3);
        for (let i = 0; i < 7; i++) {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            arr.push(d);
        }
        return arr;
    }, [selectedDate]);

    return (
        <div className="space-y-6 animate-fade-in pb-20 relative">
            <header className="sticky top-0 z-[40] bg-background-light/80 dark:bg-slate-900/80 backdrop-blur-xl px-2 pt-6 pb-2 -mx-4 px-6 border-b border-slate-100 dark:border-white/5">
                <BackButton onClick={onBack} />
                <div className="flex justify-between items-end mb-6">
                    <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">Афиша событий</h1>
                    <button
                        onClick={() => setShowFullGrid(true)}
                        className="p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-white/10 active:scale-95 transition-all text-indigo-500"
                    >
                        <span className="material-symbols-outlined">calendar_month</span>
                    </button>
                </div>

                <div className="flex gap-2 justify-between mb-2">
                    {stripDays.map((day, idx) => {
                        const isSelected = day.toDateString() === selectedDate.toDateString();
                        const isToday = day.toDateString() === new Date().toDateString();
                        const hasEvts = events.some(e => new Date(e.date).toDateString() === day.toDateString());

                        return (
                            <button
                                key={idx}
                                onClick={() => setSelectedDate(day)}
                                className={`flex-1 flex flex-col items-center py-3 rounded-2xl transition-all relative
                                    ${isSelected ? 'bg-indigo-600 text-white shadow-lg scale-105 z-10' : 'bg-white dark:bg-slate-800 text-slate-400 border border-slate-100 dark:border-white/5'}
                                `}
                            >
                                <span className="text-[10px] font-black uppercase mb-1 opacity-60">
                                    {day.toLocaleString('ru-RU', { weekday: 'short' })}
                                </span>
                                <span className="text-lg font-black">{day.getDate()}</span>
                                {hasEvts && !isSelected && <div className="absolute bottom-1.5 w-1 h-1 rounded-full bg-indigo-400" />}
                                {isToday && <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-rose-500 rounded-full" />}
                            </button>
                        );
                    })}
                </div>
            </header>

            {showFullGrid && (
                <FullCalendarGrid
                    selectedDate={selectedDate}
                    onSelect={setSelectedDate}
                    events={events}
                    onClose={() => setShowFullGrid(false)}
                />
            )}

            {loading ? (
                <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-indigo-500"></div></div>
            ) : (
                <div className="space-y-8 mt-4 px-2">
                    {filteredEvents.length > 0 ? (
                        filteredEvents.map(event => (
                            <AfishaCard
                                key={event.id}
                                event={event}
                                onNavigate={() => onNavigateToEvent(event.id)}
                                isFavorite={plan.some(p => p.id === event.collegeId)}
                            />
                        ))
                    ) : (
                        <div className="text-center py-24 bg-white dark:bg-slate-800 rounded-[3rem] border-2 border-dashed border-slate-100 dark:border-white/5 shadow-inner">
                            <div className="text-7xl mb-6 grayscale opacity-40">🗓️</div>
                            <h3 className="text-xl font-black text-slate-800 dark:text-white mb-2 uppercase tracking-tighter">Событий не найдено</h3>
                            <p className="text-slate-400 text-sm max-w-xs mx-auto font-medium">В этот день тихо. <br /> Попробуйте выбрать другую дату в ленте или календаре.</p>
                        </div>
                    )}
                </div>
            )}

            <div className="bg-gradient-to-r from-violet-600 to-indigo-700 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="size-12 bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center text-2xl">🔔</div>
                        <h4 className="text-xl font-black uppercase italic tracking-tighter">Умный контроль</h4>
                    </div>
                    <p className="text-indigo-100 text-sm font-bold leading-relaxed mb-6">
                        Мы автоматически просканируем ваш «План Поступления» и напомним о днях открытых дверей за 3 дня и накануне события.
                    </p>
                    <div className="bg-white/10 border border-white/20 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white/60">
                        Статус: Система активна
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CalendarScreen;
