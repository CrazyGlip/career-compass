
import { supabase } from '../lib/supabaseClient';
import { mockSpecialties, mockColleges, mockNews, mockShorts, mockEvents, mockTop50Professions, globalTags, defaultSubjectRelations, MOCK_QUIZZES, DDO_QUESTIONS, battleQuestions, CLASSIC_QUIZ_DATA } from '../data/mockData';
import { specialtyImages, collegeImages } from '../data/assets';
import type { Specialty, College, NewsItem, ShortVideo, PlanItem, CalendarEvent, Profession, DBQuiz, DBQuestion, DBAnswer, UserQuizResult, Tag, SubjectRelation, GameScore } from '../types';
import { safeStorage } from './safeStorage';
import { showToast } from '../components/ToastManager';

const generateUUID = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

const KEYS = {
    SPECIALTIES: 'cache_specialties',
    COLLEGES: 'cache_colleges',
    TAGS: 'cache_tags',
    NEWS: 'cache_news',
    VERSIONS: 'cache_versions',
    QUIZ_RESULTS: 'career_compass_quiz_results',
    SUBJECT_RELATIONS: 'cache_subject_relations',
    USER_COINS: 'user_coins',
    GAME_SCORES: 'user_game_scores'
};

const MEMORY_CACHE: any = {
    specialties: null,
    colleges: null,
    tags: null,
    news: null,
    subject_relations: null
};

export const api = {
    async syncData() {
        if (!supabase) return;
        try {
            const { data: serverVersions } = await supabase.from('data_versions').select('*');
            if (!serverVersions) return;

            const { data: scoreMap } = await supabase.from('college_specialty_scores').select('*');
            const scores = scoreMap || [];

            const checkAndUpdate = async (tableName: string, cacheKey: string, fetcher: () => Promise<any>) => {
                const data = await fetcher();
                const saved = safeStorage.setItem(cacheKey, data);
                if (saved) MEMORY_CACHE[tableName] = data;
            };

            await checkAndUpdate('specialties', KEYS.SPECIALTIES, async () => {
                const { data } = await supabase.from('specialties').select(`*, specialty_tags ( tag_id, weight )`);
                return data?.map((item: any) => {
                    const relatedScores = scores.filter(s => s.specialty_id === item.id && s.avg_score_2025 > 0);
                    const avg = relatedScores.length > 0 
                        ? relatedScores.reduce((a, b) => a + Number(b.avg_score_2025), 0) / relatedScores.length 
                        : item.passing_score;

                    return {
                        ...item,
                        imageUrl: item.image_url,
                        fullDescription: item.full_description,
                        passingScore: Math.round(avg * 100) / 100,
                        details: item.details || {},
                        specs: item.specialty_tags?.map((t: any) => ({ tagId: t.tag_id, weight: t.weight })) || []
                    };
                }) || [];
            });

            await checkAndUpdate('colleges', KEYS.COLLEGES, async () => {
                const { data } = await supabase.from('colleges').select(`*, college_tags ( tag_id, weight )`);
                return data?.map((item: any) => {
                    const collegeScores = scores
                        .filter(s => s.college_id === item.id)
                        .map(s => ({ specialtyId: s.specialty_id, score: Number(s.avg_score_2025) }));
                    
                    const validScores = collegeScores.filter(s => s.score > 0);
                    const avg = validScores.length > 0 
                        ? validScores.reduce((a, b) => a + b.score, 0) / validScores.length 
                        : item.passing_score;

                    return {
                        ...item,
                        fullName: item.full_name,
                        address: item.address,
                        phone: item.phone,
                        admissionLink: item.admission_link,
                        epguLink: item.epgu_link,
                        vkUrl: item.vk_url,
                        maxUrl: item.max_url,
                        websiteUrl: item.website_url,
                        geoTag: item.geo_tag,
                        imageUrl: item.image_url,
                        logoUrl: item.logo_url,
                        passingScore: Math.round(avg * 100) / 100,
                        specialtyIds: item.specialty_ids || [],
                        educationForms: item.education_forms || ['очная'],
                        specialtyScores: collegeScores,
                        hasDormitory: !!item.has_dormitory,
                        isAccessible: !!item.is_accessible,
                        gallery: item.gallery || [item.image_url],
                        // Map tags from relation table
                        specs: item.college_tags?.map((t: any) => ({ tagId: t.tag_id, weight: t.weight })) || []
                    };
                }) || [];
            });

            const { data: tagData } = await supabase.from('tags').select('*');
            if (tagData) {
                safeStorage.setItem(KEYS.TAGS, tagData);
                MEMORY_CACHE.tags = tagData;
            }

        } catch (e) { console.error('Sync Error:', e); }
    },

    async getSpecialties(): Promise<Specialty[]> {
        if (MEMORY_CACHE.specialties) return MEMORY_CACHE.specialties;
        const local = safeStorage.getItem<Specialty[]>(KEYS.SPECIALTIES);
        return local ? local : mockSpecialties;
    },

    async getColleges(): Promise<College[]> {
        if (MEMORY_CACHE.colleges) return MEMORY_CACHE.colleges;
        const local = safeStorage.getItem<College[]>(KEYS.COLLEGES);
        return local ? local : mockColleges;
    },

    async getGlobalTags(): Promise<Tag[]> {
        if (MEMORY_CACHE.tags) return MEMORY_CACHE.tags;
        const local = safeStorage.getItem<Tag[]>(KEYS.TAGS);
        return local ? local : globalTags;
    },

    async getNews(): Promise<NewsItem[]> {
        if (MEMORY_CACHE.news) return MEMORY_CACHE.news;
        const local = safeStorage.getItem<NewsItem[]>(KEYS.NEWS);
        if (local && local.length > 1) return local;
        return mockNews;
    },

    async getSubjectRelations(): Promise<SubjectRelation[]> {
        if (MEMORY_CACHE.subject_relations) return MEMORY_CACHE.subject_relations;
        const local = safeStorage.getItem<SubjectRelation[]>(KEYS.SUBJECT_RELATIONS);
        return local ? local : defaultSubjectRelations;
    },

    async registerForEvent(eventId: string) {
        if (!supabase) return { success: false, error: 'Offline' };
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return { success: false, error: 'Unauthorized' };
        
        const { error } = await supabase.from('event_participants').insert({
            event_id: eventId,
            user_id: session.user.id
        });
        
        if (error) {
            if (error.code === '23505') return { success: true }; // Already registered
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    async checkEventRegistration(eventId: string): Promise<boolean> {
        if (!supabase) return false;
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return false;
        
        const { data } = await supabase.from('event_participants')
            .select('id')
            .eq('event_id', eventId)
            .eq('user_id', session.user.id)
            .single();
            
        return !!data;
    },

    async getUserRegistrations(): Promise<string[]> {
        if (!supabase) return [];
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return [];
        
        const { data } = await supabase.from('event_participants')
            .select('event_id')
            .eq('user_id', session.user.id);
            
        return data?.map(d => d.event_id) || [];
    },

    async incrementVersion(tableName: string) {
        if (!supabase) return;
        const { data } = await supabase.from('data_versions').select('version').eq('table_name', tableName).single();
        const nextVer = (data?.version || 0) + 1;
        await supabase.from('data_versions').upsert({ table_name: tableName, version: nextVer });
    },

    async updateSubjectRelation(subjectId: string, updates: any) {
        const { specs } = updates;
        if (!supabase) return { success: true };
        await supabase.from('subject_tags').delete().eq('subject_id', subjectId);
        if (specs && specs.length > 0) {
            const payload = specs.map((s: any) => ({ subject_id: subjectId, tag_id: s.tagId, weight: s.weight }));
            const { error: insError } = await supabase.from('subject_tags').insert(payload);
            if (insError) return { success: false, error: insError.message };
        }
        await api.incrementVersion('subject_relations');
        api.syncData();
        return { success: true };
    },

    async getCoins(): Promise<number> { return parseInt(safeStorage.getItem(KEYS.USER_COINS) || '0'); },
    async addCoins(amount: number): Promise<number> {
        const current = await api.getCoins();
        const newValue = current + amount;
        safeStorage.setItem(KEYS.USER_COINS, String(newValue));
        if (supabase) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) await supabase.rpc('increment_coins', { amount_to_add: amount }).catch(e => console.error(e));
        }
        return newValue;
    },
    async saveGameScore(gameId: string, score: number): Promise<void> {
        const entry: GameScore = { id: generateUUID(), gameId, score, playedAt: new Date().toISOString() };
        const scores: GameScore[] = safeStorage.getItem(KEYS.GAME_SCORES) || [];
        scores.push(entry);
        safeStorage.setItem(KEYS.GAME_SCORES, scores);
        if (supabase) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) await supabase.from('game_scores').insert({ user_id: session.user.id, game_id: gameId, score: score });
        }
    },
    async getHighScores(gameId: string): Promise<GameScore[]> {
        const scores: GameScore[] = safeStorage.getItem(KEYS.GAME_SCORES) || [];
        return scores.filter(s => s.gameId === gameId).sort((a, b) => b.score - a.score).slice(0, 10);
    },
    async getQuizzes(): Promise<DBQuiz[]> {
        if (!supabase) return MOCK_QUIZZES;
        const { data } = await supabase.from('quizzes').select('*').eq('is_published', true).order('created_at', { ascending: false });
        return (data && data.length > 0) ? data : MOCK_QUIZZES;
    },
    async getQuizFull(id: string): Promise<DBQuiz | null> {
        if (!supabase) {
            if (id === 'ddo_test') return { ...MOCK_QUIZZES[1], questions: DDO_QUESTIONS.map((q, i) => ({ ...q, id: `q${i}`, quiz_id: id, order: i, question_type: 'battle', answers: q.answers.map((a, ai) => ({ ...a, id: `a${i}_${ai}`, question_id: `q${i}` })) })) as any };
            if (id === 'mock_battle') return { ...MOCK_QUIZZES[2], questions: battleQuestions.map((q, i) => ({ ...q, id: `q${i}`, quiz_id: id, order: i, question_type: 'battle', answers: q.answers.map((a, ai) => ({ ...a, id: `a${i}_${ai}`, question_id: `q${i}` })) })) as any };
            // Default Classic
            return { ...MOCK_QUIZZES[0], questions: CLASSIC_QUIZ_DATA.questions.map((q, i) => ({ ...q, id: `q${i}`, quiz_id: id, order: i, question_type: 'classic', answers: q.answers.map((a, ai) => ({ ...a, id: `a${i}_${ai}`, question_id: `q${i}`, score_weight: 1 })) })) as any };
        }
        
        const { data: quiz } = await supabase.from('quizzes').select('*').eq('id', id).single();
        if (!quiz) return null;
        const { data: questions } = await supabase.from('quiz_questions').select(`*, answers:quiz_answers(*)`).eq('quiz_id', id).order('order', { ascending: true });
        return { ...quiz, questions: questions || [] };
    },
    async saveQuizResult(quizId: string, quizTitle: string, scores: any, topCategory: string): Promise<void> {
        const resultId = generateUUID();
        const resultPayload: UserQuizResult = { id: resultId, user_id: 'local_user', quiz_id: quizId, quiz_title: quizTitle, top_category: topCategory, scores: scores, created_at: new Date().toISOString() };
        const localResults: UserQuizResult[] = safeStorage.getItem(KEYS.QUIZ_RESULTS) || [];
        localResults.push(resultPayload);
        
        if (safeStorage.setItem(KEYS.QUIZ_RESULTS, localResults)) {
            showToast('Результат сохранен локально', 'success');
        }

        if (supabase) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
                await supabase.from('user_quiz_results').insert({ ...resultPayload, user_id: session.user.id });
                showToast('Результат синхронизирован с облаком', 'success');
            }
        }
    },
    async getUserQuizResults(userId?: string): Promise<UserQuizResult[]> {
        let results: UserQuizResult[] = [];
        const local = safeStorage.getItem<UserQuizResult[]>(KEYS.QUIZ_RESULTS);
        if (local) results = local;
        if (supabase && userId) {
            const { data } = await supabase.from('user_quiz_results').select('*').eq('user_id', userId);
            if (data) results = [...results, ...data];
        }
        return results.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
    async getShorts(): Promise<ShortVideo[]> {
        if (!supabase) return mockShorts;
        const { data } = await supabase.from('shorts').select('*').order('created_at', { ascending: false });
        return data?.map((item:any) => ({...item, imageUrl: item.image_url, videoUrl: item.video_url, collegeId: item.college_id, specialtyId: item.specialty_id})) || mockShorts;
    },
    async getEvents(): Promise<CalendarEvent[]> {
        if (!supabase) return mockEvents;
        try {
            const { data, error } = await supabase.from('events').select('*');
            if (error) throw error;
            return data?.map((item:any) => ({
                ...item, 
                collegeId: item.college_id,
                imageUrl: item.image_url 
            })) || mockEvents;
        } catch (e) {
            console.error('Error fetching events:', e);
            return mockEvents;
        }
    },
    
    // --- College Management ---
    async updateCollege(id: string, updates: any) {
        if (!supabase) return { success: true };
        const { specs, ...mainData } = updates;
        
        // 1. Update main college data
        const dbPayload = { 
            name: mainData.name, full_name: mainData.fullName, address: mainData.address,
            city: mainData.city, phone: mainData.phone, admission_link: mainData.admissionLink,
            epgu_link: mainData.epguLink, vk_url: mainData.vkUrl, max_url: mainData.maxUrl,
            website_url: mainData.websiteUrl, geo_tag: mainData.geoTag,
            has_dormitory: mainData.hasDormitory, is_accessible: mainData.isAccessible,
            image_url: mainData.imageUrl, logo_url: mainData.logoUrl, specialty_ids: mainData.specialtyIds,
            gallery: mainData.gallery, education_forms: mainData.educationForms,
            activity_info: mainData.activityInfo
        };
        const { error } = await supabase.from('colleges').update(dbPayload).eq('id', id);
        if (error) {
            showToast('Ошибка сохранения колледжа', 'error');
            return { success: false, error: error.message };
        }

        // 2. Update College DNA (Tags)
        if (specs) {
            await supabase.from('college_tags').delete().eq('college_id', id);
            if (specs.length > 0) {
                const tagsPayload = specs.map((s: any) => ({ college_id: id, tag_id: s.tagId, weight: s.weight }));
                await supabase.from('college_tags').insert(tagsPayload);
            }
        }

        await api.incrementVersion('colleges');
        api.syncData();
        showToast('Колледж обновлен', 'success');
        return { success: true };
    },
    
    async createCollege(updates: any) { 
        if (!supabase) return { success: false, error: 'Offline' }; 
        const { error } = await supabase.from('colleges').insert(updates); 
        if (error) showToast('Ошибка создания', 'error');
        else showToast('Колледж создан', 'success');
        return { success: !error, error: error?.message }; 
    },
    
    async deleteCollege(id: string) { 
        if (!supabase) return { success: false, error: 'Offline' }; 
        const { error } = await supabase.from('colleges').delete().eq('id', id); 
        if (error) showToast('Ошибка удаления', 'error');
        else showToast('Колледж удален', 'info');
        return { success: !error, error: error?.message }; 
    },

    // --- Short Videos ---
    async createShort(data: any, setStatus?: (s: string) => void) {
        if (!supabase) return { success: false, error: 'Offline' };
        
        try {
            const { title, videoFile, collegeId, specialtyId } = data;
            if (!videoFile) throw new Error("Видеофайл не выбран");

            setStatus?.("Загрузка видео (это может занять время)...");
            
            // 1. Upload Video to Storage
            const fileExt = videoFile.name.split('.').pop();
            const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('videos')
                .upload(fileName, videoFile, { cacheControl: '3600', upsert: false });

            if (uploadError) throw uploadError;

            // 2. Get Public URL
            const { data: { publicUrl } } = supabase.storage.from('videos').getPublicUrl(fileName);

            // 3. Create DB Entry
            // NOTE: We set image_url to publicUrl as a placeholder since we don't have a separate cover
            setStatus?.("Сохранение данных...");
            const { error: dbError } = await supabase.from('shorts').insert({
                title,
                video_url: publicUrl,
                image_url: publicUrl, // Placeholder so client doesn't break
                college_id: collegeId,
                specialty_id: specialtyId,
                likes: 0,
                views: '0'
            });

            if (dbError) throw dbError;

            showToast("Видео успешно опубликовано!", "success");
            return { success: true };

        } catch (e: any) {
            console.error(e);
            return { success: false, error: e.message };
        }
    },
    
    async deleteShort(id: string) { 
        if (!supabase) return { success: false, error: 'Stub' };
        const { error } = await supabase.from('shorts').delete().eq('id', id);
        return { success: !error, error: error?.message };
    },

    async getTopProfessions() {
        const { data } = await supabase.from('top_professions').select('*');
        return data?.map((item: any) => ({
            ...item,
            salaryFrom: item.salary_from,
            salaryTo: item.salary_to,
            collegeIds: item.college_ids || [],
            relatedSpecialtyIds: item.related_specialty_ids || []
        })) || mockTop50Professions;
    },
    async createTag(d: any) {
        if (!supabase) return { success: false, error: 'Offline' };
        const { error } = await supabase.from('tags').insert(d);
        if (error) {
            showToast('Ошибка создания тега', 'error');
            return { success: false, error: error.message };
        }
        await api.incrementVersion('tags');
        api.syncData();
        showToast('Тег создан', 'success');
        return { success: true };
    },
    async deleteTag(id: string) {
        if (!supabase) return { success: false, error: 'Offline' };
        const { error } = await supabase.from('tags').delete().eq('id', id);
        if (error) {
            showToast('Ошибка удаления тега', 'error');
            return { success: false, error: error.message };
        }
        await api.incrementVersion('tags');
        api.syncData();
        showToast('Тег удален', 'info');
        return { success: true };
    },
    async createNews(d: any) { return { success: false, error: 'Stub' } },
    async updateNews(id: string, d: any) { return { success: false, error: 'Stub' } },
    async deleteNews(id: string) { return { success: false, error: 'Stub' } },
    async createEvent(d: any) { return { success: false, error: 'Stub' } },
    async updateEvent(id: string, d: any) { return { success: false, error: 'Stub' } },
    async deleteEvent(id: string) { return { success: false, error: 'Stub' } },
    async getLikeStatus(vid: string, uid: string) { return { liked: false, count: 0 } },
    async toggleLike(vid: string, uid: string) { return { success: true } },
    async createQuiz(d: any) { return { success: false, error: 'Stub', id: 'new' } },
    async deleteQuiz(id: string) { return { success: false, error: 'Stub' } },
    async createQuestion(d: any) { return { success: false, error: 'Stub' } },
    async deleteQuestion(id: string) { return { success: false, error: 'Stub' } },
    async createSpecialty(d: any) { return { success: false, error: 'Stub' } },
    async deleteSpecialty(id: string) { return { success: false, error: 'Stub' } },
    async createProfession(d: any) { return { success: false, error: 'Stub' } },
    async updateProfession(id: number, d: any) { return { success: false, error: 'Stub' } },
    async deleteProfession(id: number) { return { success: false, error: 'Stub' } },
    async updateSpecialty(id: string, updates: any) {
        if (!supabase) return { success: true };
        const { specs, ...mainData } = updates;
        const dbPayload = { 
            title: mainData.title, 
            description: mainData.description, 
            full_description: mainData.fullDescription, 
            passing_score: mainData.passingScore, 
            details: mainData.details 
        };
        const { error } = await supabase.from('specialties').update(dbPayload).eq('id', id);
        if (error) {
            showToast('Ошибка сохранения', 'error');
            return { success: false, error: error.message };
        }
        if (specs) {
            await supabase.from('specialty_tags').delete().eq('specialty_id', id);
            if (specs.length > 0) {
                const tagsPayload = specs.map((s: any) => ({ specialty_id: id, tag_id: s.tagId, weight: s.weight }));
                await supabase.from('specialty_tags').insert(tagsPayload);
            }
        }
        await api.incrementVersion('specialties');
        api.syncData();
        showToast('Специальность обновлена', 'success');
        return { success: true };
    },
};
