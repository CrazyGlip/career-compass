
import { supabase } from '../lib/supabaseClient';
import { mockSpecialties } from '../data/specialties';
import { mockColleges } from '../data/colleges';
import { DDO_QUESTIONS, MOCK_QUIZZES } from '../data/mockData';

// Helper to generate valid UUIDs
const generateUUID = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

export const KLIMOV_QUIZ_UUID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

const createLogger = () => {
    let logs: string[] = [];
    return {
        log: (msg: string) => {
            console.log(msg);
            logs.push(`[${new Date().toLocaleTimeString()}] ${msg}`);
        },
        getLogs: () => logs.join('\n')
    };
};

const MOCK_EVENTS_FOR_DB = [
    { 
        id: generateUUID(), 
        college_id: 'lmk', 
        title: 'Металлургический бум 2025', 
        description: 'Вас ждет грандиозный День открытых дверей! Экскурсия по современным мастерским "Профессионалитета", встреча с амбассадорами НЛМК и мастер-класс по выплавке стали (VR).',
        image_url: 'https://images.unsplash.com/photo-1523050335392-93851179ae22?w=800',
        date: '2025-04-20T10:00:00', 
        location: 'г. Липецк, ул. Фрунзе, 1',
        type: 'openDay' 
    },
    { 
        id: generateUUID(), 
        college_id: 'lksait', 
        title: 'BIM-Архитектор будущего', 
        description: 'Попробуйте себя в роли цифрового архитектора. Мы покажем, как с нуля создать 3D-модель современного жилого комплекса и проверить его на прочность.',
        image_url: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800',
        date: '2025-05-12T14:00:00', 
        location: 'г. Липецк, ул. Студеновская, 1',
        type: 'masterClass',
        is_urgent: true
    },
    { 
        id: generateUUID(), 
        college_id: 'kiivms', 
        title: 'CyberFest 2025: IT и ИИ', 
        description: 'Крупнейший региональный хакатон для абитуриентов. Соревнования по робототехнике, VR-зона и презентация ИТ-специальностей от ведущих разработчиков Липецка.',
        image_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800',
        date: '2025-06-15T11:00:00', 
        location: 'г. Липецк, ул. Московская, 30',
        type: 'forum' 
    },
    { 
        id: generateUUID(), 
        college_id: 'lkis', 
        title: 'Гастрономическое шоу "Вкусно 48"', 
        description: 'Стань шеф-поваром на один день! Мастер-классы от лучших поваров Липецка, дегустации и знакомство с лабораториями пищевых технологий.',
        image_url: 'https://images.unsplash.com/photo-1556910103-1c02745a30bf?w=800',
        date: '2025-04-25T12:00:00', 
        location: 'г. Липецк, ул. Гвардейская, 4',
        type: 'masterClass' 
    },
    { 
        id: generateUUID(), 
        college_id: 'gtk', 
        title: 'Техно-Встреча в Грязях', 
        description: 'Знакомство с современным оборудованием для ремонта электровозов. Встреча с представителями РЖД и консультация по целевому обучению.',
        image_url: 'https://images.unsplash.com/photo-1474487059590-f217672ec3e3?w=800',
        date: '2025-04-30T10:30:00', 
        location: 'г. Грязи, ул. Пирогова, 1',
        type: 'openDay' 
    },
    { 
        id: generateUUID(), 
        college_id: 'loki_igumnova', 
        title: 'Арт-фестиваль "Творческий Липецк"', 
        description: 'Выставка работ студентов-дизайнеров, концерты народных ансамблей и прослушивания для абитуриентов музыкальных направлений.',
        image_url: 'https://images.cloudinary.com/photo-1460661419201-fd4cecdf8a8b?w=800',
        date: '2025-05-20T11:00:00', 
        location: 'г. Липецк, ул. Космонавтов, 54',
        type: 'exhibition' 
    }
];

export const seedEvents = async () => {
    if (!supabase) return { success: false, message: 'Supabase not connected' };
    const { log, getLogs } = createLogger();
    log('📅 СИНХРОНИЗАЦИЯ АФИШИ СОБЫТИЙ...');

    try {
        // Удаляем старые записи перед загрузкой новых (опционально)
        // await supabase.from('events').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        
        let count = 0;
        for (const event of MOCK_EVENTS_FOR_DB) {
            const { error } = await supabase.from('events').upsert(event);
            if (!error) count++;
            else log(`❌ Ошибка события [${event.title}]: ${error.message}`);
        }
        log(`✨ Готово! Загружено событий: ${count}`);
        return { success: true, message: getLogs() };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
};

export const runManualCollegeImport = async () => { return {success:true, message:''}; };
export const runSpecialtySync = async () => { return {success:true, message:''}; };
export const runSpecialtyScoreImport = async () => { return {success:true, message:''}; };
export const seedAllQuizzes = async () => { return {success:true, message:''}; };
export const seedFullKlimovTest = async () => { return {success:true, message:''}; };
