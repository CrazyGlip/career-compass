
const QUOTA_EXCEEDED_ERRORS = [
    'QuotaExceededError',
    'NS_ERROR_DOM_QUOTA_REACHED',
];

// Ключи, которые можно безопасно удалять при нехватке места (в порядке приоритета удаления)
const EXPENDABLE_KEYS = [
    'cache_news',           // Самое неважное
    'cache_versions',       // Можно перекачать
    'cache_tags',           // Можно восстановить из моков
    'cache_specialties',    // Тяжелые данные, но восстановимы
    'cache_colleges',       // Тяжелые данные, но восстановимы
    'cache_subject_relations'
];

export const safeStorage = {
    getItem<T>(key: string): T | null {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } catch (e) {
            console.error(`Error reading ${key} from storage`, e);
            return null;
        }
    },

    getRawItem(key: string): string | null {
        try {
            return localStorage.getItem(key);
        } catch (e) {
            console.error(`Error reading ${key} from storage`, e);
            return null;
        }
    },

    setItem(key: string, value: any): boolean {
        try {
            const stringValue = JSON.stringify(value);
            localStorage.setItem(key, stringValue);
            return true;
        } catch (e: any) {
            if (this.isQuotaError(e)) {
                console.warn('Storage quota exceeded! Attempting cleanup...');
                const cleared = this.clearSpace();
                if (cleared) {
                    // Пробуем записать снова после очистки
                    try {
                        localStorage.setItem(key, JSON.stringify(value));
                        return true;
                    } catch (retryError) {
                        console.error('Still no space after cleanup.', retryError);
                        window.dispatchEvent(new CustomEvent('app-toast', {
                            detail: { type: 'error', message: 'Память телефона переполнена! Не удалось сохранить данные.' }
                        }));
                        return false;
                    }
                }
            }
            console.error('Storage error:', e);
            return false;
        }
    },

    setRawItem(key: string, value: string): boolean {
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (e: any) {
            if (this.isQuotaError(e)) {
                console.warn('Storage quota exceeded! Attempting cleanup...');
                const cleared = this.clearSpace();
                if (cleared) {
                    try {
                        localStorage.setItem(key, value);
                        return true;
                    } catch (retryError) {
                        return false;
                    }
                }
            }
            console.error('Storage error:', e);
            return false;
        }
    },

    removeItem(key: string) {
        try {
            localStorage.removeItem(key);
        } catch (e) {
            console.error(`Error removing ${key}`, e);
        }
    },

    clearSpace(): boolean {
        let freed = false;
        for (const key of EXPENDABLE_KEYS) {
            if (localStorage.getItem(key)) {
                localStorage.removeItem(key);
                console.log(`[SafeStorage] Cleared cache key: ${key}`);
                freed = true;
                // Пытаемся освободить место по одному ключу за раз
                // В реальном сценарии можно проверять размер, но здесь просто удаляем и пробуем
                break;
            }
        }
        return freed;
    },

    isQuotaError(e: any): boolean {
        return (
            e instanceof DOMException &&
            (QUOTA_EXCEEDED_ERRORS.includes(e.name) ||
                // Firefox
                e.code === 1014 ||
                // Webkit
                e.code === 22 ||
                // IE
                (e as any).number === -2147024882)
        );
    }
};