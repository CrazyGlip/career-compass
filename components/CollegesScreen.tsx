
import React, { useState, useMemo, useEffect } from 'react';
import { api } from '../services/api';
import CollegeCard from './CollegeCard';
import SearchBar from './SearchBar';
import FilterPanel from './FilterPanel';
import type { PlanItem, College, Specialty, Tag, CalendarEvent } from '../types';
import { useDebounce } from '../hooks/useDebounce';

const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button onClick={onClick} className="flex items-center space-x-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group mb-4">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
    <span className="font-semibold">На главный</span>
  </button>
);

interface CollegesScreenProps {
  onNavigate: (id: string) => void;
  onBack: () => void;
  plan: PlanItem[];
  onAddToPlan: (id: string, type: 'specialty' | 'college') => void;
  onRemoveFromPlan: (id: string) => void;
  recommendedTags?: { primary: string[], secondary: string[], primaryId?: string, secondaryId?: string };
  userScores?: Record<string, number>;
  tagMetadata?: Tag[];
}

const CollegesScreen: React.FC<CollegesScreenProps> = ({
  onNavigate,
  onBack,
  plan,
  onAddToPlan,
  onRemoveFromPlan,
  userScores,
  tagMetadata
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const [colleges, setColleges] = useState<College[]>([]);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCity, setSelectedCity] = useState('');
  const [userScore, setUserScore] = useState('');
  const [selectedForm, setSelectedForm] = useState('any');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [colData, specData, eventData] = await Promise.all([
        api.getColleges(),
        api.getSpecialties(),
        api.getEvents()
      ]);
      setColleges(colData);
      setSpecialties(specData);
      setEvents(eventData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const cities = useMemo(() => Array.from(new Set(colleges.map(c => c.city).filter(Boolean))).sort(), [colleges]);

  const calculateCollegeMatch = (college: College) => {
    if (!userScores || Object.keys(userScores).length === 0) return 0;
    const collegeSpecialties = specialties.filter(s => college.specialtyIds.includes(s.id));
    let maxSpecMatch = 0;
    collegeSpecialties.forEach(spec => {
      if (spec.specs && spec.specs.length > 0) {
        let specMatch = 0;
        spec.specs.forEach(s => {
          const userInterest = userScores[s.tagId] || 0;
          if (userInterest > 0) {
            const tagInfo = tagMetadata?.find(t => t.id === s.tagId);
            const isDomain = tagInfo?.category === 'domain';
            specMatch += (s.weight / 100) * userInterest * (isDomain ? 1.5 : 1.0);
          }
        });
        if (specMatch > maxSpecMatch) maxSpecMatch = specMatch;
      }
    });
    return maxSpecMatch;
  };

  const filteredColleges = useMemo(() => {
    let items = colleges;
    if (debouncedSearchQuery) {
      const q = debouncedSearchQuery.toLowerCase();
      items = items.filter(c => c.name.toLowerCase().includes(q) || c.fullName?.toLowerCase().includes(q));
    }
    if (selectedCity) items = items.filter(c => c.city === selectedCity);
    if (userScore) {
      const score = parseFloat(userScore);
      if (!isNaN(score)) items = items.filter(c => c.passingScore <= score);
    }
    if (selectedForm !== 'any') items = items.filter(c => c.educationForms && c.educationForms.includes(selectedForm));
    if (userScores && Object.keys(userScores).length > 0) items = [...items].sort((a, b) => calculateCollegeMatch(b) - calculateCollegeMatch(a));
    return items;
  }, [debouncedSearchQuery, colleges, specialties, selectedCity, userScore, selectedForm, userScores, tagMetadata]);

  const handleTogglePlan = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (plan.some(item => item.id === id)) onRemoveFromPlan(id);
    else onAddToPlan(id, 'college');
  };

  const handleResetFilters = () => { setSelectedCity(''); setUserScore(''); setSelectedForm('any'); setSearchQuery(''); };

  return (
    <div className="space-y-6 animate-fade-in pb-16 relative">
      <BackButton onClick={onBack} />

      <div className="bg-matte-indigo/80 backdrop-blur-xl p-8 rounded-[2.5rem] border border-indigo-100 dark:bg-indigo-900/10 dark:border-white/5 text-center space-y-2 mb-8">
        <h1 className="text-4xl md:text-5xl font-black text-slate-800 dark:text-white tracking-tight">Где учиться?</h1>
        <p className="text-slate-500 dark:text-slate-400 text-lg font-medium">Колледжи и техникумы региона</p>
      </div>

      <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Название или направление (ИТ, Сварка...)" />
      <FilterPanel cities={cities} selectedCity={selectedCity} onCityChange={setSelectedCity} userScore={userScore} onUserScoreChange={setUserScore} selectedForm={selectedForm} onFormChange={setSelectedForm} onReset={handleResetFilters} />

      {loading ? (
        <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-sky-500"></div></div>
      ) : filteredColleges.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredColleges.map(college => {
            const nearestEvent = events
              .filter(e => e.collegeId === college.id && new Date(e.date) >= new Date())
              .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];

            return (
              <CollegeCard
                key={college.id}
                college={college}
                onClick={() => onNavigate(college.id)}
                isInPlan={plan.some(item => item.id === college.id)}
                onTogglePlan={(e) => handleTogglePlan(e, college.id)}
                recommendationLevel={calculateCollegeMatch(college) >= 100 ? 'gold' : calculateCollegeMatch(college) >= 40 ? 'green' : null}
                upcomingEvent={nearestEvent}
              />
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 px-6 bg-white dark:bg-slate-800/50 rounded-3xl border border-slate-200 dark:border-white/10 shadow-sm">
          <div className="text-6xl mb-4">🏛️</div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Ничего не найдено</h3>
          <p className="text-slate-500 dark:text-slate-400">Попробуйте изменить параметры фильтрации.</p>
          <button onClick={handleResetFilters} className="mt-4 text-sky-600 font-bold hover:underline">Сбросить фильтры</button>
        </div>
      )}
    </div>
  );
};

export default CollegesScreen;
