import { useEffect, useMemo, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import NurseDashboard, { PatientsPage } from './pages/NurseDashboard';
import StartPage from './pages/StartPage';
import StoryPage from './pages/StoryPage';
import PatientPage from './pages/PatientPage';
import SessionPage from './pages/SessionPage';
import FamilyLinePage from './pages/FamilyLinePage';
import OutcomesPage from './pages/OutcomesPage';
import CallPage from './pages/CallPage';
import FieldStudyPage from './pages/FieldStudyPage';
import { JuryBoardPage, JuryJoinPage } from './pages/JuryPages';
import CardPage from './pages/CardPage';
import CirclePage from './pages/CirclePage';
import HomePage from './pages/HomePage';
import { MicDeniedPage, NotFoundPage, UnsupportedPage } from './pages/InfoPages';

export default function App() {
  const location = useLocation();
  // The curtain is an authored moment for leaving the landing page only. Moving between app screens
  // (which nurses do dozens of times a shift) gets a quick 200 ms settle instead.
  const prev = useRef<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const curtain = useMemo(() => prev.current === '/' && location.pathname !== '/', [location.pathname]);
  useEffect(() => {
    prev.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    // jump, don't glide: the curtain covers the move
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  return (
    <>
    {curtain && <div key={`curtain-${location.pathname}`} className="page-curtain" aria-hidden />}
    <div key={location.pathname} className={`min-h-full ${curtain ? 'animate-page-landing' : 'animate-page'}`}>
      <Routes location={location}>
        <Route path="/" element={<StartPage />} />
        <Route path="/nurse" element={<NurseDashboard />} />
        <Route path="/patients" element={<PatientsPage />} />
        <Route path="/story" element={<StoryPage />} />
        <Route path="/patient/:id" element={<PatientPage />} />
        <Route path="/session/:id" element={<SessionPage />} />
        <Route path="/call/:id" element={<CallPage />} />
        <Route path="/line/:id" element={<FamilyLinePage />} />
        <Route path="/outcomes" element={<OutcomesPage />} />
        <Route path="/field" element={<FieldStudyPage />} />
        <Route path="/jury" element={<JuryBoardPage />} />
        <Route path="/j" element={<JuryJoinPage />} />
        <Route path="/home/:id" element={<HomePage />} />
        <Route path="/card/:token" element={<CardPage />} />
        <Route path="/circle/:id" element={<CirclePage />} />
        <Route path="/mic-denied" element={<MicDeniedPage />} />
        <Route path="/unsupported" element={<UnsupportedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
    </>
  );
}
