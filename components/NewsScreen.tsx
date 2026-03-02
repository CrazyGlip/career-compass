
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { NewsItem } from '../types';

// Fixed: Added missing interface for NewsScreen props
interface NewsScreenProps {
  onBack: () => void;
  onNavigateToDetail: (id: string) => void;
}

const NewsScreen: React.FC<NewsScreenProps> = ({ onBack, onNavigateToDetail }) => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('Все');
  const filters = ['Все', 'Поступление', 'События', 'Карьера', 'Советы'];

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const fetchData = async () => {
      try {
        const data = await api.getNews();
        if (isMounted) {
          setNews(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredNews = activeFilter === 'Все' ? news : news.filter(n => n.tags.includes(activeFilter));

  return (
    <div className="space-y-6 animate-fade-in relative pb-20">
      <header className="sticky top-0 z-40 bg-background-light/80 dark:bg-slate-900/80 backdrop-blur-xl px-2 pt-6 pb-4 border-b border-slate-100 dark:border-white/5">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Новости</h1>
          <button className="w-10 h-10 flex items-center justify-center bg-white dark:bg-slate-800 rounded-full border border-slate-200 dark:border-white/10 shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-2 px-2">
          {filters.map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-5 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${activeFilter === f ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/5 text-slate-400'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <div className="flex justify-center py-20 animate-spin"><div className="h-10 w-10 border-4 border-primary border-t-transparent rounded-full"></div></div>
      ) : (
        <div className="flex flex-col gap-6 pt-4">
          {filteredNews.map((item, idx) => (
            <article
              key={item.id}
              onClick={() => onNavigateToDetail(item.id)}
              className={`bg-white dark:bg-slate-800 rounded-4xl border border-slate-200 dark:border-white/5 overflow-hidden flex flex-col group active:scale-[0.98] transition-transform shadow-sm ${idx === 0 ? 'col-span-2' : ''}`}
            >
              <div className={`relative ${idx === 0 ? 'aspect-[16/10]' : 'aspect-video'} overflow-hidden`}>
                <img src={item.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                <div className="absolute top-4 left-4 flex gap-2">
                  {item.tags.map(tag => (
                    <span key={tag} className="bg-accent-green/90 text-emerald-900 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="p-6">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">{item.date}</div>
                <h2 className={`font-extrabold leading-tight mb-3 text-slate-900 dark:text-white ${idx === 0 ? 'text-2xl' : 'text-lg'}`}>{item.title}</h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed line-clamp-2">{item.summary}</p>
                <div className="mt-5 flex items-center text-slate-900 dark:text-white font-bold text-sm">
                  Читать статью
                  <svg xmlns="http://www.w3.org/2000/svg" className="ml-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default NewsScreen;
