import { useState, useMemo } from 'react';
import type { UserQuizResult, Subject, SubjectRelation, PlanItem, Specialty, RecommendationWeights } from '../types';

interface UseRecSysProps {
    userQuizResults: UserQuizResult[];
    subjects: Subject[];
    subjectRelations: SubjectRelation[];
    plan: PlanItem[];
    allSpecialties: Specialty[];
    totalQuizzesInDB: number;
    initialWeights?: RecommendationWeights;
}

export function useRecSys({
    userQuizResults,
    subjects,
    subjectRelations,
    plan,
    allSpecialties,
    totalQuizzesInDB,
    initialWeights
}: UseRecSysProps) {
    const defaultWeights: RecommendationWeights = {
        quizWeight: 40,
        gradeWeight: 30,
        subjectLikeWeight: 20,
        planLikeWeight: 10,
        baseQuizScore: 15,
        baseGradeScore: 40,
        baseLikeScore: 30,
        basePlanScore: 20
    };

    const [recWeights, setRecWeights] = useState<RecommendationWeights>(initialWeights || defaultWeights);

    const { aggregatedScores, analysisCompleteness } = useMemo(() => {
        const scores: Record<string, number> = {};
        if (!userQuizResults.length && !subjects.length && !plan.length) {
            return { aggregatedScores: {}, analysisCompleteness: 0 };
        }

        const quizF = recWeights.quizWeight / 100;
        const gradeF = recWeights.gradeWeight / 100;
        const subjLikeF = recWeights.subjectLikeWeight / 100;
        const planF = recWeights.planLikeWeight / 100;

        const applyScore = (tagId: string, amount: number, factor: number) => {
            if (!tagId) return;
            scores[tagId] = (scores[tagId] || 0) + (amount * factor);
        };

        userQuizResults.forEach(result => {
            Object.entries(result.scores).forEach(([tagId, val]) => {
                applyScore(tagId, (val as number) * recWeights.baseQuizScore, quizF);
            });
        });

        subjects.filter(s => s.grade >= 4).forEach(subj => {
            const rel = subjectRelations.find(r => r.subjectId === subj.id);
            if (rel) {
                const gradeBoost = subj.grade === 5 ? recWeights.baseGradeScore : recWeights.baseGradeScore / 2;
                rel.tags.forEach(t => applyScore(t.tagId, gradeBoost * (t.weight / 100), gradeF));
            }
        });

        subjects.filter(s => s.isFavorite).forEach(subj => {
            const rel = subjectRelations.find(r => r.subjectId === subj.id);
            if (rel) {
                rel.tags.forEach(t => applyScore(t.tagId, recWeights.baseLikeScore * (t.weight / 100), subjLikeF));
            }
        });

        plan.forEach(item => {
            const data = allSpecialties.find(s => s.id === item.id);
            if (data && data.specs) {
                data.specs.forEach(t => applyScore(t.tagId, recWeights.basePlanScore * (t.weight / 100), planF));
            }
        });

        let completeness = (subjects.some(s => s.isFavorite) ? 10 : 0) +
            (totalQuizzesInDB > 0 ? (new Set(userQuizResults.map(r => r.quiz_id)).size / totalQuizzesInDB) * 40 : 0) +
            (plan.some(p => p.type === 'specialty') ? 25 : 0) +
            (plan.some(p => p.type === 'college') ? 25 : 0);

        return {
            aggregatedScores: scores,
            analysisCompleteness: Math.min(100, Math.round(completeness))
        };
    }, [userQuizResults, subjects, subjectRelations, plan, allSpecialties, recWeights, totalQuizzesInDB]);

    return {
        aggregatedScores,
        analysisCompleteness,
        recWeights,
        setRecWeights
    };
}
