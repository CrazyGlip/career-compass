
import { ChecklistItem, CalendarEvent } from '../types';
import { api } from '../services/api';

// We now support dynamic event lookup for checklists
// Note: Since this is a pure function used in state initializers, 
// we might need to handle the "data ready" state elsewhere, 
// but for simple cases it will fallback to generic text.

export const generateChecklist = (type: 'college' | 'specialty', id: string, availableEvents: CalendarEvent[] = []): ChecklistItem[] => {
    if (type === 'college') {
        // Find real upcoming events for this college from the provided array
        const collegeEvents = availableEvents
            .filter(e => e.collegeId === id && new Date(e.date) >= new Date())
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const checklist: ChecklistItem[] = [
            { id: 'visit-site', text: 'Изучить официальный сайт', isCompleted: false, type: 'link', payload: '#' },
            { id: 'prepare-docs', text: 'Собрать документы: Паспорт, Аттестат, 4 фото (3х4)', isCompleted: false, type: 'info' },
            { id: 'med-cert', text: 'Получить мед. справку 086/у', isCompleted: false, type: 'info' },
            { id: 'submit-app', text: 'Подать заявление (с 20 июня)', isCompleted: false, type: 'info' },
        ];

        // Add dynamic event entries
        if (collegeEvents.length > 0) {
            collegeEvents.slice(0, 2).forEach(ev => {
                checklist.unshift({
                    id: `event-${ev.id}`,
                    text: `Посетить: ${ev.title} (${new Date(ev.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })})`,
                    isCompleted: false,
                    type: 'navigation',
                    payload: { name: 'eventDetail', eventId: ev.id }
                });
            });
        } else {
            checklist.unshift({ id: 'open-day', text: 'Узнать дату Дня открытых дверей', isCompleted: false, type: 'navigation', payload: { name: 'calendar' } });
        }

        return checklist;
    }

    if (type === 'specialty') {
         return [
            { id: 'read-skills', text: 'Изучить необходимые навыки', isCompleted: false, type: 'info' },
            { id: 'check-salary', text: 'Оценить зарплатные перспективы', isCompleted: false, type: 'info' },
            { id: 'choose-college', text: 'Выбрать колледж для поступления', isCompleted: false, type: 'info' },
            { id: 'watch-reviews', text: 'Посмотреть видео/обзоры профессии', isCompleted: false, type: 'navigation', payload: { name: 'shorts' } },
        ];
    }
    
    return [];
};
