
import React, { useState, useMemo, useEffect } from 'react';
import { api } from '../services/api';
import SpecialtyCard from './SpecialtyCard';
import SearchBar from './SearchBar';
import FilterPanel from './FilterPanel';
import type { PlanItem, Specialty, College, Tag } from '../types';
import { useDebounce } from '../hooks/useDebounce';

const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
    <button onClick={onClick} className="flex items-center space-x-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors group mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        <span className="font-semibold">На главный</span>
    </button>
);

interface SpecialtiesScreenProps {
    onNavigate: (id: string) => void;
    onBack: () => void;
    plan: PlanItem[];
    onAddToPlan: (id: string, type: 'specialty' | 'college') => void;
    onRemoveFromPlan: (id: string) => void;
    userScores?: Record<string, number>;
    tagMetadata?: Tag[];
}

const SpecialtiesScreen: React.FC<SpecialtiesScreenProps> = ({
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

    const [specialties, setSpecialties] = useState<Specialty[]>([]);
    const [colleges, setColleges] = useState<College[]>([]);
    const [loading, setLoading] = useState(true);

    const [selectedCity, setSelectedCity] = useState('');
    const [userScore, setUserScore] = useState('');
    const [selectedForm, setSelectedForm] = useState('any');

    const fetchData = async () => {
        try {
            setLoading(true);
            const [specsData, colData] = await Promise.all([
                api.getSpecialties(),
                api.getColleges()
            ]);
            // Stable initial sort by title to prevent jumping
            setSpecialties(specsData.sort((a, b) => a.title.localeCompare(b.title)));
            setColleges(colData);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const calculateMatch = (spec: Specialty): { score: number, reason?: string } => {
        if (!userScores || Object.keys(userScores).length === 0) return { score: 0 };

        let totalScore = 0;
        let topTagReason = '';
        let topTagContribution = 0;

        if (!spec.specs || spec.specs.length === 0) return { score: 0 };

        spec.specs.forEach(s => {
            const userInterest = userScores[s.tagId] || 0;
            if (userInterest > 0) {
                const tagInfo = tagMetadata?.find(t => t.id === s.tagId);
                const isDomain = tagInfo?.category === 'domain';
                const multiplier = isDomain ? 1.5 : 1.0;
                const contribution = (s.weight / 100) * userInterest * multiplier;
                totalScore += contribution;
                if (isDomain && contribution > topTagContribution) {
                    topTagContribution = contribution;
                    topTagReason = tagInfo?.name || '';
                }
            }
        });
        return { score: totalScore, reason: topTagReason };
    };

    const filteredSpecialties = useMemo(() => {
        let items = specialties.map(s => {
            const { score, reason } = calculateMatch(s);
            return { ...s, _score: score, _reason: reason };
        });

        if (debouncedSearchQuery) {
            const query = debouncedSearchQuery.toLowerCase();
            items = items.filter(spec =>
                spec.title.toLowerCase().includes(query) ||
                spec.tags?.some(tag => tag.toLowerCase().includes(query))
            );
        }

        if (selectedCity || userScore || selectedForm !== 'any') {
            const matchingColleges = colleges.filter(c => {
                if (selectedCity && c.city !== selectedCity) return false;
                if (userScore) {
                    const score = parseFloat(userScore);
                    if (!isNaN(score) && c.passingScore > score) return false;
                }
                if (selectedForm !== 'any' && (!c.educationForms || !c.educationForms.includes(selectedForm))) return false;
                return true;
            });

            const matchingCollegeIds = new Set(matchingColleges.map(c => c.id));
            items = items.filter(spec => {
                return colleges.some(c => matchingCollegeIds.has(c.id) && c.specialtyIds.includes(spec.id));
            });
        }

        // Recommendation Sorting: Only apply if we actually have user-specific data
        // Also ensuring stable tie-breaking by title to prevent jumping
        if (userScores && Object.keys(userScores).length > 0) {
            items = items.sort((a, b) => {
                const scoreDiff = (b._score || 0) - (a._score || 0);
                if (Math.abs(scoreDiff) < 0.1) return a.title.localeCompare(b.title);
                return scoreDiff;
            });
        } else {
            items = items.sort((a, b) => a.title.localeCompare(b.title));
        }

        return items;
    }, [debouncedSearchQuery, specialties, colleges, selectedCity, userScore, selectedForm, userScores, tagMetadata]);

    return (
        <div className="space-y-6 animate-fade-in pb-16 relative">

            <BackButton onClick={onBack} />

            <div className="bg-matte-rose/80 backdrop-blur-xl p-8 rounded-[2.5rem] border border-pink-100 dark:bg-rose-900/10 dark:border-white/5 text-center space-y-2 mb-8">
                <h1 className="text-4xl md:text-5xl font-black text-slate-800 dark:text-white tracking-tight">На кого учиться?</h1>
                <p className="text-slate-500 dark:text-slate-400 text-lg font-medium">Твоё призвание здесь</p>
            </div>

            <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Найти профессию..." />

            <FilterPanel
                cities={useMemo(() => Array.from(new Set(colleges.map(c => c.city).filter(Boolean))).sort(), [colleges])}
                selectedCity={selectedCity} onCityChange={setSelectedCity}
                userScore={userScore} onUserScoreChange={setUserScore}
                selectedForm={selectedForm} onFormChange={setSelectedForm}
                onReset={() => { setSelectedCity(''); setUserScore(''); setSelectedForm('any'); setSearchQuery(''); }}
            />

            {loading ? (
                <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-sky-500"></div></div>
            ) : filteredSpecialties.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredSpecialties.map((spec) => (
                        <SpecialtyCard
                            key={spec.id}
                            specialty={spec}
                            onClick={() => onNavigate(spec.id)}
                            isInPlan={plan.some(item => item.id === spec.id)}
                            onTogglePlan={(e) => { e.stopPropagation(); plan.some(i => i.id === spec.id) ? onRemoveFromPlan(spec.id) : onAddToPlan(spec.id, 'specialty'); }}
                            recommendationLevel={spec._score >= 100 ? 'gold' : spec._score >= 40 ? 'green' : null}
                            matchReason={spec._reason}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 bg-white dark:bg-slate-800/50 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="text-6xl mb-4">🔍</div>
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Ничего не найдено</h3>
                    <button onClick={() => { setSelectedCity(''); setUserScore(''); setSelectedForm('any'); setSearchQuery(''); }} className="mt-4 text-sky-600 font-bold hover:underline">Сбросить фильтры</button>
                </div>
            )}
        </div>
    );
};

export default SpecialtiesScreen;
