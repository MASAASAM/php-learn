import { useCallback, useState } from 'react';
import { Menu, Play, X } from 'lucide-react';
import { CurriculumSection } from './components/CurriculumSection';
import { DashboardSection } from './components/DashboardSection';
import { FrameworksSection } from './components/FrameworksSection';
import { QuizSection } from './components/QuizSection';
import { SandboxSection } from './components/SandboxSection';
import { SetupSection } from './components/SetupSection';
import { useLearningProgress } from './hooks/useLearningProgress';
import type { AppSection, CurriculumTrack } from './types/learning';

const NAV_LINKS: Array<{ id: AppSection; label: string }> = [
  { id: 'dashboard', label: '学習進捗' },
  { id: 'setup', label: '環境構築' },
  { id: 'curriculum', label: '文法・API' },
  { id: 'frameworks', label: 'フレームワーク' },
  { id: 'quiz', label: 'クイズ' },
];

export default function App() {
  const {
    progress,
    toggleComplete,
    recordQuizAttempt,
    incrementSandboxRuns,
    setLastVisited,
    resetProgress,
  } = useLearningProgress();

  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [curriculumTrack, setCurriculumTrack] = useState<CurriculumTrack>('syntax');
  const [sandboxInitialCode, setSandboxInitialCode] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigateTo = useCallback(
    (section: AppSection, subTrack?: CurriculumTrack) => {
      setActiveSection(section);
      if (subTrack) setCurriculumTrack(subTrack);
      setLastVisited(section);
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setLastVisited]
  );

  const handleOpenSandboxWithCode = useCallback(
    (code: string) => {
      setSandboxInitialCode(code);
      setActiveSection('sandbox');
      setLastVisited('sandbox');
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setLastVisited]
  );

  const handleConsumeSandboxCode = useCallback(() => {
    setSandboxInitialCode(null);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            PHP Craft
          </button>

          {/* Zone 2: 5 clean single-line text navigation links */}
          <nav
            aria-label="メインナビゲーション"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigateTo(link.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-indigo-700 border-indigo-600'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('sandbox')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                activeSection === 'sandbox'
                  ? 'bg-indigo-700 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>コード実行</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="メニューを開く"
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="モバイルナビゲーション"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigateTo(link.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {activeSection === 'dashboard' && (
          <DashboardSection
            progress={progress}
            onNavigate={navigateTo}
            onResetProgress={resetProgress}
          />
        )}

        {activeSection === 'setup' && (
          <SetupSection
            completedIds={progress.completedIds}
            onToggleComplete={toggleComplete}
            onOpenSandboxWithCode={handleOpenSandboxWithCode}
          />
        )}

        {activeSection === 'curriculum' && (
          <CurriculumSection
            activeTrack={curriculumTrack}
            onTrackChange={setCurriculumTrack}
            completedIds={progress.completedIds}
            onToggleComplete={toggleComplete}
            onOpenSandboxWithCode={handleOpenSandboxWithCode}
          />
        )}

        {activeSection === 'frameworks' && (
          <FrameworksSection
            completedIds={progress.completedIds}
            onToggleComplete={toggleComplete}
          />
        )}

        {activeSection === 'quiz' && (
          <QuizSection
            onRecordAttempt={recordQuizAttempt}
            onGoToDashboard={() => navigateTo('dashboard')}
          />
        )}

        {activeSection === 'sandbox' && (
          <SandboxSection
            initialCode={sandboxInitialCode}
            onConsumeInitialCode={handleConsumeSandboxCode}
            onRecordRun={incrementSandboxRuns}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>PHP Craft — PHP 8 学習・実践ガイド</p>
          <div className="flex flex-wrap items-center gap-5">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => navigateTo(link.id)}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigateTo('sandbox')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              サンドボックス
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
