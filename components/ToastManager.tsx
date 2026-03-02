
import React, { useState, useEffect } from 'react';

export interface ToastEvent {
    id: number;
    type: 'success' | 'error' | 'info';
    message: string;
}

const ToastManager: React.FC = () => {
    const [toasts, setToasts] = useState<ToastEvent[]>([]);

    useEffect(() => {
        const handleToast = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            const newToast: ToastEvent = {
                id: Date.now(),
                type: detail.type || 'info',
                message: detail.message
            };
            setToasts(prev => [...prev, newToast]);

            // Auto remove after 3 seconds
            setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== newToast.id));
            }, 3500);
        };

        window.addEventListener('app-toast', handleToast);
        return () => window.removeEventListener('app-toast', handleToast);
    }, []);

    if (toasts.length === 0) return null;

    return (
        <div className="fixed top-4 left-0 right-0 z-[150] flex flex-col items-center gap-2 pointer-events-none px-4">
            {toasts.map(toast => (
                <div 
                    key={toast.id}
                    className={`
                        pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl backdrop-blur-md border animate-fade-in-down
                        ${toast.type === 'success' ? 'bg-emerald-500/90 text-white border-emerald-400/50' : 
                          toast.type === 'error' ? 'bg-red-500/90 text-white border-red-400/50' : 
                          'bg-slate-800/90 text-white border-slate-700/50'}
                    `}
                >
                    <span className="text-xl">
                        {toast.type === 'success' && '✅'}
                        {toast.type === 'error' && '⚠️'}
                        {toast.type === 'info' && 'ℹ️'}
                    </span>
                    <p className="text-sm font-bold leading-tight">{toast.message}</p>
                </div>
            ))}
        </div>
    );
};

// Helper function to dispatch toasts from non-React files
export const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('app-toast', {
            detail: { type, message }
        }));
    }
};

export default ToastManager;
