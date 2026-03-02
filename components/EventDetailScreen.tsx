
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { CalendarEvent, College } from '../types';
import { safeStorage } from '../services/safeStorage';
import SmartImage from './SmartImage';
import { showToast } from './ToastManager';

interface EventDetailScreenProps {
    eventId: string;
    onBack: () => void;
    onNavigateToCollege: (id: string) => void;
    user?: any;
    onNavigateToAuth: () => void;
}

const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
    <button
        onClick={onClick}
        className="fixed top-6 left-6 z-[100] p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-2xl text-slate-900 dark:text-white shadow-2xl hover:scale-105 active:scale-95 transition-all border border-white/20"
    >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
        </svg>
    </button>
);

const EventDetailScreen: React.FC<EventDetailScreenProps> = ({ eventId, onBack, onNavigateToCollege, user, onNavigateToAuth }) => {
    const [event, setEvent] = useState<CalendarEvent | null>(null);
    const [organizer, setOrganizer] = useState<College | null>(null);
    const [loading, setLoading] = useState(true);
    const [isRegistered, setIsRegistered] = useState(false);
    const [registering, setRegistering] = useState(false);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const [evs, cols] = await Promise.all([api.getEvents(), api.getColleges()]);
                const found = evs.find(e => e.id === eventId);
                if (found) {
                    setEvent(found);
                    const col = cols.find(c => c.id === found.collegeId);
                    setOrganizer(col || null);

                    if (user) {
                        const regStatus = await api.checkEventRegistration(eventId);
                        setIsRegistered(regStatus);
                    }
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [eventId, user]);

    const handleRegister = async () => {
        if (!user) {
            // Save current state for redirect after auth
            safeStorage.setRawItem('auth_redirect', JSON.stringify({ name: 'eventDetail', eventId }));
            showToast('Войдите, чтобы записаться', 'info');
            onNavigateToAuth();
            return;
        }

        setRegistering(true);
        const res = await api.registerForEvent(eventId);
        if (res.success) {
            setIsRegistered(true);
            showToast('Вы успешно записаны!', 'success');
        } else {
            showToast('Ошибка при записи: ' + res.error, 'error');
        }
        setRegistering(false);
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-[70vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    if (!event) {
        return (
            <div className="text-center py-20 px-6">
                <p className="text-slate-400 mb-6">Событие не найдено или было удалено.</p>
                <button onClick={onBack} className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-bold shadow-lg">Вернуться назад</button>
            </div>
        );
    }

    const date = new Date(event.date);
    const isPast = date < new Date();

    return (
        <div className="animate-fade-in pb-20 space-y-6 relative">
            <BackButton onClick={onBack} />

            <div className="relative h-80 md:h-[28rem] rounded-[3rem] overflow-hidden shadow-2xl">
                <SmartImage src={event.imageUrl || ''} alt={event.title} className="w-full h-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent"></div>

                <div className="absolute bottom-10 left-10 right-10">
                    <div className="flex flex-wrap gap-3 mb-6">
                        <span className="bg-indigo-500 text-white px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg backdrop-blur-sm border border-white/10">
                            {event.type === 'openDay' ? 'День открытых дверей' : event.type === 'masterClass' ? 'Мастер-класс' : 'Мероприятие'}
                        </span>
                        {isPast && (
                            <span className="bg-slate-700/80 text-slate-300 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg backdrop-blur-sm">
                                Прошедшее
                            </span>
                        )}
                        {event.isUrgent && (
                            <span className="bg-rose-500 text-white px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg animate-pulse">
                                Срочное
                            </span>
                        )}
                        {isRegistered && (
                            <span className="bg-emerald-500 text-white px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg flex items-center gap-1.5">
                                <span className="material-symbols-outlined text-sm">check_circle</span>
                                Вы записаны
                            </span>
                        )}
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black text-white leading-tight uppercase tracking-tighter drop-shadow-2xl mb-2">
                        {event.title}
                    </h1>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-2">
                <div className="md:col-span-2 space-y-8">
                    <div className="bg-white dark:bg-slate-800 p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-white/5">
                        <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter mb-6 flex items-center gap-3">
                            <span className="material-symbols-outlined text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 p-2 rounded-xl">description</span>
                            О мероприятии
                        </h2>
                        <p className="text-slate-600 dark:text-slate-200 text-xl leading-relaxed whitespace-pre-wrap font-medium">
                            {event.description}
                        </p>
                    </div>

                    <div className="bg-white dark:bg-slate-800 p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-white/5">
                        <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter mb-8 flex items-center gap-3">
                            <span className="material-symbols-outlined text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 p-2 rounded-xl">location_on</span>
                            Место и время
                        </h2>
                        <div className="space-y-6">
                            <div className="flex items-center gap-6 group">
                                <div className="size-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined text-3xl">event</span>
                                </div>
                                <div>
                                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Дата</p>
                                    <p className="text-xl font-bold text-slate-800 dark:text-white leading-none">
                                        {date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-6 group">
                                <div className="size-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined text-3xl">schedule</span>
                                </div>
                                <div>
                                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Начало</p>
                                    <p className="text-xl font-bold text-slate-800 dark:text-white leading-none">
                                        {date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-6 group">
                                <div className="size-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined text-3xl">place</span>
                                </div>
                                <div>
                                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Адрес</p>
                                    <p className="text-xl font-bold text-slate-800 dark:text-white leading-none">
                                        {event.location}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="space-y-8">
                    {organizer && (
                        <div
                            onClick={() => onNavigateToCollege(organizer.id)}
                            className="bg-slate-900 text-white p-10 rounded-[3rem] shadow-2xl relative overflow-hidden group cursor-pointer active:scale-[0.98] transition-all border border-white/5"
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/20 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                            <h3 className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-8">Организатор</h3>
                            <div className="flex items-center gap-5 mb-8">
                                <div className="size-20 rounded-3xl bg-white p-2 overflow-hidden shadow-lg border-2 border-indigo-500/30 flex-shrink-0">
                                    <img src={organizer.logoUrl} className="w-full h-full object-contain" alt="" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-2xl font-black leading-tight uppercase tracking-tighter line-clamp-2">{organizer.name}</p>
                                    <p className="text-xs text-indigo-300 font-bold uppercase tracking-widest mt-1">{organizer.city}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between text-xs font-black uppercase text-indigo-400/80 pt-6 border-t border-white/10 group-hover:text-white transition-colors">
                                <span>Профиль колледжа</span>
                                <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                            </div>
                        </div>
                    )}

                    <div className="bg-white dark:bg-slate-800 p-10 rounded-[3rem] shadow-xl border border-slate-100 dark:border-white/5 relative overflow-hidden">
                        <div className="text-center relative z-10">
                            <div className="size-24 rounded-full bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-5xl mx-auto mb-6 shadow-inner animate-bounce-slow">
                                {isPast ? '🤐' : (isRegistered ? '✅' : '🔥')}
                            </div>
                            <h3 className="text-2xl font-black text-slate-800 dark:text-white uppercase mb-3 tracking-tighter leading-none">
                                {isPast ? 'Событие прошло' : (isRegistered ? 'Вы идете!' : 'Хочу пойти')}
                            </h3>
                            <p className="text-slate-400 text-sm font-bold mb-8 leading-relaxed px-4">
                                {isPast
                                    ? 'Запись закрыта. Следите за новыми событиями в календаре.'
                                    : (isRegistered ? 'Вы в списке участников. Мы пришлем напоминание за день до начала.' : 'Запишитесь, и ваши данные будут переданы в колледж для регистрации.')}
                            </p>
                            {!isPast && (
                                <button
                                    onClick={handleRegister}
                                    disabled={isRegistered || registering}
                                    className={`w-full py-5 font-black uppercase rounded-2xl shadow-xl active:scale-95 transition-all text-sm tracking-widest ${isRegistered ? 'bg-emerald-500 text-white cursor-default opacity-80' : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-500/30'}`}
                                >
                                    {registering ? 'Запись...' : (isRegistered ? 'В списке участников' : 'Записаться')}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EventDetailScreen;
