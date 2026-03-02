
import type { CalendarEvent } from '../types';

export const mockEvents: CalendarEvent[] = [
    { 
        id: 'evt1', 
        collegeId: 'lmk', 
        title: 'День открытых дверей ЛМК', 
        description: 'Вас ждет экскурсия по современным мастерским "Профессионалитета", встреча с директорами институтов и консультации по подаче документов.',
        imageUrl: 'https://images.unsplash.com/photo-1523050335392-93851179ae22?w=800',
        date: '2025-03-22T10:00:00', 
        location: 'г. Липецк, ул. Фрунзе, 1',
        type: 'openDay' 
    },
    { 
        id: 'evt2', 
        collegeId: 'lksait', 
        title: 'Мастер-класс: BIM-моделирование', 
        description: 'Попробуйте себя в роли цифрового архитектора. Мы покажем, как создаются 3D-модели современных жилых комплексов.',
        imageUrl: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800',
        date: '2025-04-12T14:00:00', 
        location: 'г. Липецк, ул. Студеновская, 1',
        type: 'masterClass',
        isUrgent: true
    },
    { 
        id: 'evt3', 
        collegeId: 'kiivms', 
        title: 'Кибер-фест 2025', 
        description: 'Крупнейшее событие для любителей технологий. Соревнования по робототехнике, VR-зоны и презентации IT-специальностей.',
        imageUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800',
        date: '2025-05-15T11:00:00', 
        location: 'г. Липецк, ул. Московская, 30',
        type: 'forum' 
    },
    { 
        id: 'evt4', 
        collegeId: 'lmk_med', 
        title: 'Белые халаты: День в медицине', 
        description: 'Узнайте все о профессии медсестры и фельдшера. Практические занятия в симуляционных центрах.',
        imageUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800',
        date: '2025-03-29T12:00:00', 
        location: 'г. Липецк, ул. 8 Марта, 1',
        type: 'openDay' 
    },
    { 
        id: 'evt5', 
        collegeId: 'ekit', 
        title: 'Техно-Среда в Ельце', 
        description: 'Встреча с работодателями Елецкого района. Узнай, где ждут молодых специалистов после выпуска.',
        imageUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800',
        date: '2025-04-05T10:30:00', 
        location: 'г. Елец, ул. Мира, 10',
        type: 'forum' 
    }
];
