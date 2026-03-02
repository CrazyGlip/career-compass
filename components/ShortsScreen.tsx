
import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import type { ShortVideo, College, Specialty } from '../types';
import { supabase } from '../lib/supabaseClient';

interface ShortsScreenProps {
    onBack: () => void;
    onNavigateToAuth: () => void;
    onNavigateToCollege: (id: string) => void;
    onNavigateToSpecialty: (id: string) => void;
    onLike?: () => void;
}

const ShortsScreen: React.FC<ShortsScreenProps> = ({ onBack, onNavigateToAuth, onNavigateToCollege, onNavigateToSpecialty, onLike }) => {
    const [videos, setVideos] = useState<ShortVideo[]>([]);
    const [loading, setLoading] = useState(true);
    const [isMuted, setIsMuted] = useState(true);
    const containerRef = useRef<HTMLDivElement>(null);
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

    useEffect(() => {
        let isMounted = true;
        setLoading(true);

        const load = async () => {
            const [vids, cols, specs] = await Promise.all([
                api.getShorts(),
                api.getColleges(),
                api.getSpecialties()
            ]);
            if (isMounted) {
                setVideos(vids);
                setLoading(false);
            }
        };
        load();

        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">

            {/* Desktop Close Button (Outside the phone frame) */}
            <button
                onClick={onBack}
                className="hidden md:flex absolute top-6 right-6 z-[60] p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors backdrop-blur-md group"
                title="Закрыть"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 group-hover:rotate-90 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>

            {/* Main "Phone" Container */}
            <div className="w-full h-full md:w-[400px] md:h-[85vh] md:max-h-[850px] md:rounded-[2.5rem] overflow-hidden relative bg-black shadow-2xl md:border-8 md:border-slate-800 ring-1 ring-white/10">

                {/* Top Header Overlay (Inside phone) */}
                <div className="absolute top-0 left-0 right-0 z-30 pt-14 md:pt-8 pb-4 px-6 flex items-center justify-between pointer-events-none">
                    <button onClick={onBack} className="pointer-events-auto flex items-center justify-center size-10 rounded-full bg-white/20 backdrop-blur-md border border-white/20 text-white shadow-sm active:scale-95 transition-all md:hidden">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                    </button>
                    <div className="bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 shadow-sm mx-auto md:mx-0">
                        <h2 className="text-white text-[10px] font-extrabold tracking-widest uppercase">Рекомендации</h2>
                    </div>
                    <div className="size-10 md:hidden"></div>
                </div>

                {/* Scroll Container */}
                <div ref={containerRef} className="h-full w-full overflow-y-scroll snap-y snap-mandatory no-scrollbar rounded-[2rem]">
                    {videos.map((video, idx) => (
                        <div key={video.id} className="h-full w-full snap-start relative bg-slate-900">
                            <video
                                ref={el => { videoRefs.current[idx] = el; }}
                                src={video.videoUrl}
                                className="h-full w-full object-cover"
                                loop playsInline muted={isMuted}
                                autoPlay={idx === 0}
                            />

                            {/* Right Action Sidebar */}
                            <div className="absolute right-4 bottom-48 z-30 flex flex-col items-center gap-6">
                                <div className="flex flex-col items-center gap-1">
                                    <button onClick={() => onLike && onLike()} className="size-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white active:scale-90 transition-transform hover:bg-white/20">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" /></svg>
                                    </button>
                                    <span className="text-white text-[10px] font-bold drop-shadow-md">{video.likes}</span>
                                </div>
                                <button onClick={() => setIsMuted(!isMuted)} className="size-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white active:scale-90 transition-transform hover:bg-white/20">
                                    {isMuted ? (
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>
                                    ) : (
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                                    )}
                                </button>
                            </div>

                            {/* Bottom Info Overlay */}
                            <div className="absolute bottom-28 left-0 w-full z-20 px-6 pb-4 flex flex-col gap-3 pr-20 pointer-events-none">
                                <div className="px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 w-fit pointer-events-auto">
                                    <p className="text-white text-sm font-medium leading-tight">{video.title}</p>
                                </div>
                                <div className="flex flex-wrap gap-2 pointer-events-auto">
                                    {video.collegeId && (
                                        <button onClick={() => onNavigateToCollege(video.collegeId!)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-fresh-green text-emerald-900 border border-white/20 text-[10px] font-bold shadow-sm active:scale-95 transition-transform hover:bg-white hover:text-emerald-700">
                                            🎓 {video.collegeName || 'Колледж'}
                                        </button>
                                    )}
                                    {video.specialtyId && (
                                        <button onClick={() => onNavigateToSpecialty(video.specialtyId!)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-matte-indigo text-indigo-900 border border-white/20 text-[10px] font-bold shadow-sm active:scale-95 transition-transform hover:bg-white hover:text-indigo-700">
                                            💼 {video.specialtyTitle || 'Специальность'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ShortsScreen;
