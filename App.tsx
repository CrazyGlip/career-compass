
import React, { useState, useEffect, useMemo, Suspense } from 'react';
import type { View, PlanItem, AchievementState, RecommendationWeights, ThemeMode, Subject, SubjectRelation, Tag, UserQuizResult, Specialty, College, CalendarEvent } from './types';
import { api } from './services/api';
import { generateChecklist } from './data/checklistTemplates';
import { safeStorage } from './services/safeStorage';
import { showToast } from './components/ToastManager';
import { useRecSys } from './hooks/useRecSys';

// Eager Imports (Critical Path)
import DashboardScreen from './components/DashboardScreen';
import AuthScreen from './components/AuthScreen';
import BottomNav from './components/BottomNav';
import AchievementNotification from './components/AchievementNotification';
import ToastManager from './components/ToastManager';
import { achievements } from './data/achievements';
import { supabase } from './lib/supabaseClient';

// Lazy Imports (Code Splitting)
const MyPlanScreen = React.lazy(() => import('./components/MyPlanScreen'));
const SpecialtiesScreen = React.lazy(() => import('./components/SpecialtiesScreen'));
const SpecialtyDetailScreen = React.lazy(() => import('./components/SpecialtyDetailScreen'));
const CollegesScreen = React.lazy(() => import('./components/CollegesScreen'));
const CollegeDetailScreen = React.lazy(() => import('./components/CollegeDetailScreen'));
const EducationTypeSelectionScreen = React.lazy(() => import('./components/EducationTypeSelectionScreen'));
const QuizScreen = React.lazy(() => import('./components/QuizScreen'));
const QuizResultView = React.lazy(() => import('./components/QuizResultView'));
const ProfileScreen = React.lazy(() => import('./components/ProfileScreen'));
const Top50Screen = React.lazy(() => import('./components/Top50Screen'));
const CalendarScreen = React.lazy(() => import('./components/CalendarScreen'));
const EventDetailScreen = React.lazy(() => import('./components/EventDetailScreen'));
const ShortsScreen = React.lazy(() => import('./components/ShortsScreen'));
const NewsScreen = React.lazy(() => import('./components/NewsScreen'));
const NewsDetailScreen = React.lazy(() => import('./components/NewsDetailScreen'));
const SettingsScreen = React.lazy(() => import('./components/SettingsScreen'));
const GameCenterScreen = React.lazy(() => import('./components/GameCenterScreen'));
const OnboardingScreen = React.lazy(() => import('./components/OnboardingScreen'));

// Lazy Games
const EnergyGame = React.lazy(() => import('./components/games/EnergyGame'));
const BugHunterGame = React.lazy(() => import('./components/games/BugHunterGame'));
const ChefGame = React.lazy(() => import('./components/games/ChefGame'));
const TriageGame = React.lazy(() => import('./components/games/TriageGame'));
const LogisticsGame = React.lazy(() => import('./components/games/LogisticsGame'));
const SecurityGame = React.lazy(() => import('./components/games/SecurityGame'));
const ArchitectGame = React.lazy(() => import('./components/games/ArchitectGame'));
const AgroDroneGame = React.lazy(() => import('./components/games/AgroDroneGame'));

const PageLoader = () => (
  <div className="flex justify-center items-center min-h-[50vh] animate-fade-in">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary dark:border-white"></div>
  </div>
);

const App: React.FC = () => {
  const [view, setView] = useState<View>({ name: 'dashboard' });
  const [history, setHistory] = useState<View[]>([]);
  const [showOnboarding, setShowOnboarding] = useState(() => !safeStorage.getItem('onboarding_complete'));
  const [plan, setPlan] = useState<PlanItem[]>(() => {
    const saved = safeStorage.getItem<PlanItem[]>('career_plan');
    return saved || [];
  });
  const [user, setUser] = useState<any>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => (safeStorage.getRawItem('theme') as ThemeMode) || 'light');

  const [userQuizResults, setUserQuizResults] = useState<UserQuizResult[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>(() => {
    const saved = safeStorage.getItem<Subject[]>('calculatorSubjects');
    return saved || [];
  });
  const [subjectRelations, setSubjectRelations] = useState<SubjectRelation[]>([]);
  const [globalTags, setGlobalTags] = useState<Tag[]>([]);
  const [allSpecialties, setAllSpecialties] = useState<Specialty[]>([]);
  const [allColleges, setAllColleges] = useState<College[]>([]);
  const [allEvents, setAllEvents] = useState<CalendarEvent[]>([]);
  const [totalQuizzesInDB, setTotalQuizzesInDB] = useState(4);

  const [achievementState, setAchievementState] = useState<AchievementState>(() => {
    const saved = safeStorage.getItem<AchievementState>('achievement_state');
    return saved || {
      hasCalculatedScore: false,
      planCount: 0,
      quizzesPassed: 0,
      specialtiesInPlan: 0,
      collegesInPlan: 0,
      videosWatched: 0,
      hasUsedComparison: false,
      videosLiked: 0
    };
  });

  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() => {
    const saved = safeStorage.getItem<string[]>('unlockedAchievements');
    return saved || [];
  });

  const [activeNotification, setActiveNotification] = useState<any>(null);

  const initialRecWeights = () => {
    const saved = safeStorage.getItem<RecommendationWeights>('rec_weights');
    return saved || {
      quizWeight: 40,
      gradeWeight: 30,
      subjectLikeWeight: 20,
      planLikeWeight: 10,
      baseQuizScore: 15,
      baseGradeScore: 40,
      baseLikeScore: 30,
      basePlanScore: 20
    };
  };

  const loadRecData = async () => {
    const [qRes, sRels, gTags, specs, colData, quizzes, eventData] = await Promise.all([
      api.getUserQuizResults(user?.id),
      api.getSubjectRelations(),
      api.getGlobalTags(),
      api.getSpecialties(),
      api.getColleges(),
      api.getQuizzes(),
      api.getEvents()
    ]);
    setUserQuizResults(qRes);
    setSubjectRelations(sRels);
    setGlobalTags(gTags);
    setAllSpecialties(specs);
    setAllColleges(colData);
    setAllEvents(eventData);
    setTotalQuizzesInDB(quizzes.length || 4);

    // Push Logic for Events
    const planCollegeIds = new Set(plan.filter(p => p.type === 'college').map(p => p.id));
    const registeredEventIds = user ? await api.getUserRegistrations() : [];
    const today = new Date();

    eventData.forEach(ev => {
      const evDate = new Date(ev.date);
      const diffDays = Math.ceil((evDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      const isRemindSet = safeStorage.getRawItem(`remind_${ev.id}`) === 'true';
      const isRegistered = registeredEventIds.includes(ev.id);

      if ((planCollegeIds.has(ev.collegeId) || isRemindSet || ev.isUrgent || isRegistered) && diffDays >= 0 && diffDays <= 3) {
        const lastNotif = safeStorage.getRawItem(`notified_${ev.id}_${diffDays}`);
        if (!lastNotif) {
          const msg = diffDays === 0 ? `Событие уже СЕГОДНЯ: ${ev.title}` : `Напоминание: через ${diffDays} дн. ${ev.title}`;
          setTimeout(() => showToast(msg, (ev.isUrgent || isRegistered) ? 'error' : 'info'), 3000);
          safeStorage.setRawItem(`notified_${ev.id}_${diffDays}`, 'true');
        }
      }
    });
  };

  useEffect(() => {
    loadRecData();
  }, [user, view.name]);

  const { aggregatedScores, analysisCompleteness, recWeights, setRecWeights } = useRecSys({
    userQuizResults,
    subjects,
    subjectRelations,
    plan,
    allSpecialties,
    totalQuizzesInDB,
    initialWeights: initialRecWeights()
  });

  useEffect(() => {
    if (supabase) {
      const handleUser = (session: any) => {
        const currUser = session?.user || null;
        setUser(currUser);

        // Check for Auth Redirect memory
        const redirectStr = safeStorage.getRawItem('auth_redirect');
        if (currUser && redirectStr) {
          try {
            const target = JSON.parse(redirectStr);
            safeStorage.removeItem('auth_redirect');
            setView(target);
          } catch (e) { console.error(e); }
        }
      };
      supabase.auth.getSession().then(({ data: { session } }) => handleUser(session));
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => handleUser(session));
      return () => subscription.unsubscribe();
    }
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (isDark) root.classList.add('dark'); else root.classList.remove('dark');
    safeStorage.setRawItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    safeStorage.setItem('career_plan', plan);
    setAchievementState(prev => ({
      ...prev, planCount: plan.length,
      specialtiesInPlan: plan.filter(p => p.type === 'specialty').length,
      collegesInPlan: plan.filter(p => p.type === 'college').length
    }));
  }, [plan]);

  useEffect(() => {
    safeStorage.setItem('achievement_state', achievementState);
    achievements.forEach(ach => {
      if (!unlockedAchievements.includes(ach.id) && ach.condition(achievementState)) {
        setUnlockedAchievements(prev => {
          const next = [...prev, ach.id];
          safeStorage.setItem('unlockedAchievements', next);
          return next;
        });
        setActiveNotification(ach);
        window.dispatchEvent(new CustomEvent('achievements_updated'));
      }
    });
  }, [achievementState, unlockedAchievements]);

  const navigateTo = (newView: View) => {
    setHistory(prev => [...prev, view]);
    setView(newView);
    window.scrollTo(0, 0);
  };

  const navigateBack = () => {
    if (history.length > 0) {
      const newHistory = [...history];
      const lastView = newHistory.pop()!;
      setHistory(newHistory);
      setView(lastView);
    } else {
      setView({ name: 'dashboard' });
    }
  };

  const renderContent = () => {
    return (
      <Suspense fallback={<PageLoader />}>
        {(() => {
          switch (view.name) {
            case 'dashboard': return <DashboardScreen setView={navigateTo} user={user} achievementProgress={{ unlocked: unlockedAchievements.length, total: achievements.length }} />;
            case 'myPlan': return <MyPlanScreen plan={plan} onRemoveFromPlan={(id) => setPlan(p => p.filter(x => x.id !== id))} onUpdateChecklistItem={(pid, cid, val) => setPlan(p => p.map(x => x.id === pid ? { ...x, checklist: x.checklist.map(c => c.id === cid ? { ...c, isCompleted: val } : c) } : x))} onNavigateToSpecialty={(id) => navigateTo({ name: 'specialtyDetail', specialtyId: id })} onNavigateToCollege={(id) => navigateTo({ name: 'collegeDetail', collegeId: id })} onNavigateToCalculator={() => navigateTo({ name: 'profile' })} onNavigateToCalendar={() => navigateTo({ name: 'calendar' })} onNavigateToSpecialtiesList={() => navigateTo({ name: 'specialties' })} onNavigateToCollegesList={() => navigateTo({ name: 'colleges' })} onBack={navigateBack} onCompare={() => setAchievementState(p => ({ ...p, hasUsedComparison: true }))} onNavigate={navigateTo} user={user} onNavigateToAuth={() => navigateTo({ name: 'auth' })} aggregatedScores={aggregatedScores} analysisCompleteness={analysisCompleteness} userQuizResults={userQuizResults} allSpecialties={allSpecialties} allColleges={allColleges} onNavigateToEvent={(id) => navigateTo({ name: 'eventDetail', eventId: id })} />;
            case 'specialties': return <SpecialtiesScreen onNavigate={(id) => navigateTo({ name: 'specialtyDetail', specialtyId: id })} onBack={navigateBack} plan={plan} onAddToPlan={(id, type) => !plan.some(p => p.id === id) && setPlan(p => [...p, { id, type, checklist: generateChecklist(type, id, allEvents) }])} onRemoveFromPlan={(id) => setPlan(p => p.filter(x => x.id !== id))} userScores={aggregatedScores} tagMetadata={globalTags} />;
            case 'specialtyDetail': return <SpecialtyDetailScreen specialtyId={view.specialtyId} onBack={navigateBack} onNavigateToCollege={(id) => navigateTo({ name: 'collegeDetail', collegeId: id })} isInPlan={plan.some(p => p.id === view.specialtyId)} onAddToPlan={(id, type) => setPlan(p => [...p, { id, type, checklist: generateChecklist(type, id, allEvents) }])} onRemoveFromPlan={(id) => setPlan(p => p.filter(x => x.id !== id))} />;
            case 'colleges': return <CollegesScreen onNavigate={(id) => navigateTo({ name: 'collegeDetail', collegeId: id })} onBack={navigateBack} plan={plan} onAddToPlan={(id, type) => !plan.some(p => p.id === id) && setPlan(p => [...p, { id, type, checklist: generateChecklist(type, id, allEvents) }])} onRemoveFromPlan={(id) => setPlan(p => p.filter(x => x.id !== id))} userScores={aggregatedScores} tagMetadata={globalTags} />;
            case 'collegeDetail': return <CollegeDetailScreen collegeId={view.collegeId} onBack={navigateBack} onNavigateToSpecialty={(id) => navigateTo({ name: 'specialtyDetail', specialtyId: id })} isInPlan={plan.some(p => p.id === view.collegeId)} onAddToPlan={(id, type) => setPlan(p => [...p, { id, type, checklist: generateChecklist(type, id, allEvents) }])} onRemoveFromPlan={(id) => setPlan(p => p.filter(x => x.id !== id))} onNavigateToCalendar={() => navigateTo({ name: 'calendar' })} onNavigateToEvent={(id) => navigateTo({ name: 'eventDetail', eventId: id })} />;
            case 'educationTypeSelection': return <EducationTypeSelectionScreen onNavigate={() => navigateTo({ name: 'colleges' })} onBack={navigateBack} />;
            case 'quiz': return <QuizScreen onBack={navigateBack} onNavigate={navigateTo} quizId={view.quizId} quizType={view.quizType} onQuizComplete={async () => { setAchievementState(p => ({ ...p, quizzesPassed: p.quizzesPassed + 1 })); await loadRecData(); }} aggregatedScores={aggregatedScores} analysisCompleteness={analysisCompleteness} userQuizResults={userQuizResults} />;
            case 'quizResult': return <QuizResultView {...view} onBack={() => navigateTo({ name: 'myPlan' })} onNavigateToCollege={(id) => navigateTo({ name: 'collegeDetail', collegeId: id })} onNavigateToCollegesList={() => navigateTo({ name: 'colleges' })} onNavigate={navigateTo} aggregatedScores={aggregatedScores} analysisCompleteness={analysisCompleteness} userQuizResults={userQuizResults} hasFavorites={subjects.some(s => s.isFavorite) && achievementState.hasCalculatedScore} hasLikedSpecialty={plan.some(p => p.type === 'specialty')} hasLikedCollege={plan.some(p => p.type === 'college')} />;
            case 'profile': return <ProfileScreen onBack={navigateBack} onCalculateScore={() => { setAchievementState(p => ({ ...p, hasCalculatedScore: true })); const s = safeStorage.getItem<Subject[]>('calculatorSubjects'); if (s) setSubjects(s); }} onNavigateToPlan={() => navigateTo({ name: 'myPlan' })} />;
            case 'top50': return <Top50Screen onBack={navigateBack} onNavigateToCollege={(id) => navigateTo({ name: 'collegeDetail', collegeId: id })} onNavigateToSpecialty={(id) => navigateTo({ name: 'specialtyDetail', specialtyId: id })} />;
            case 'calendar': return <CalendarScreen onBack={navigateBack} onNavigateToCollege={(id) => navigateTo({ name: 'collegeDetail', collegeId: id })} onNavigateToEvent={(id) => navigateTo({ name: 'eventDetail', eventId: id })} />;
            case 'eventDetail': return <EventDetailScreen eventId={view.eventId} onBack={navigateBack} onNavigateToCollege={(id) => navigateTo({ name: 'collegeDetail', collegeId: id })} user={user} onNavigateToAuth={() => navigateTo({ name: 'auth' })} />;
            case 'shorts': return <ShortsScreen onBack={navigateBack} onNavigateToAuth={() => navigateTo({ name: 'auth' })} onNavigateToCollege={(id) => navigateTo({ name: 'collegeDetail', collegeId: id })} onNavigateToSpecialty={(id) => navigateTo({ name: 'specialtyDetail', specialtyId: id })} onLike={() => setAchievementState(p => ({ ...p, videosLiked: p.videosLiked + 1 }))} />;
            case 'news': return <NewsScreen onBack={navigateBack} onNavigateToDetail={(id) => navigateTo({ name: 'newsDetail', newsId: id })} />;
            case 'newsDetail': return <NewsDetailScreen newsId={view.newsId} onBack={navigateBack} />;
            case 'auth': return <AuthScreen onBack={navigateBack} onSuccess={() => navigateTo({ name: 'dashboard' })} />;
            case 'settings': return <SettingsScreen onBack={navigateBack} onReplayOnboarding={() => { safeStorage.removeItem('onboarding_complete'); window.location.reload(); }} currentTheme={theme} onThemeChange={setTheme} onReset={() => { localStorage.clear(); window.location.reload(); }} recWeights={recWeights} onUpdateWeights={(w) => { setRecWeights(w); safeStorage.setItem('rec_weights', w); }} onNavigate={navigateTo} />;
            case 'gameCenter': return <GameCenterScreen onNavigate={navigateTo} onBack={navigateBack} />;
            case 'securityGame': return <SecurityGame onBack={navigateBack} onWin={(s) => { api.addCoins(Math.floor(s / 10)); navigateBack(); }} />;
            case 'architectGame': return <ArchitectGame onBack={navigateBack} onWin={(s) => { api.addCoins(Math.floor(s / 10)); navigateBack(); }} />;
            case 'agroDroneGame': return <AgroDroneGame onBack={navigateBack} onWin={(s) => { api.addCoins(Math.floor(s / 10)); navigateBack(); }} />;
            case 'energyGame': return <EnergyGame onBack={navigateBack} onWin={(s) => { api.addCoins(Math.floor(s / 10)); navigateBack(); }} />;
            case 'bugHunterGame': return <BugHunterGame onBack={navigateBack} onWin={(s) => { api.addCoins(Math.floor(s / 10)); navigateBack(); }} />;
            case 'chefGame': return <ChefGame onBack={navigateBack} onWin={(s) => { api.addCoins(Math.floor(s / 10)); navigateBack(); }} />;
            case 'triageGame': return <TriageGame onBack={navigateBack} onWin={(s) => { api.addCoins(Math.floor(s / 10)); navigateBack(); }} />;
            case 'logisticsGame': return <LogisticsGame onBack={navigateBack} onWin={(s) => { api.addCoins(Math.floor(s / 10)); navigateBack(); }} />;
            default: return <DashboardScreen setView={navigateTo} user={user} />;
          }
        })()}
      </Suspense>
    );
  };

  if (showOnboarding) return <Suspense fallback={<PageLoader />}><OnboardingScreen onComplete={(a) => { safeStorage.setItem('onboarding_complete', 'true'); setShowOnboarding(false); if (a === 'quiz') navigateTo({ name: 'quiz' }); }} /></Suspense>;

  const showNav = !['shorts', 'auth', 'energyGame', 'bugHunterGame', 'chefGame', 'triageGame', 'logisticsGame', 'securityGame', 'architectGame', 'agroDroneGame', 'eventDetail'].includes(view.name);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      <ToastManager />
      <main className={`pb-24 max-w-7xl mx-auto w-full px-4 ${showNav ? 'pt-6' : ''}`}>{renderContent()}</main>
      {showNav && <BottomNav activeTab={view.name as any} onSelect={(t) => navigateTo({ name: t as any })} />}
      {activeNotification && <AchievementNotification achievement={activeNotification} onClose={() => setActiveNotification(null)} />}
    </div>
  );
};

export default App;
