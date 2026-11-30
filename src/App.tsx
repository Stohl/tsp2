import { useEffect } from 'react';
import { HashRouter, Navigate, NavLink, Route, Routes, matchPath, useLocation } from 'react-router-dom';
import { LibraryContext, useAsync } from './data/hooks';
import { loadLibrary } from './data/load';
import { useStore } from './state/store';
import { useToast } from './state/toast';
import { Icon, type IconName } from './components/Icon';
import { LoadError, Spinner } from './components/ui';
import { BrandMark } from './components/BrandMark';
import { WordSheetHost } from './features/word/WordSheet';
import { HomePage } from './features/home/HomePage';
import { WelcomePage } from './features/home/WelcomePage';
import { PracticePage } from './features/practice/PracticePage';
import { SpellingPage } from './features/spelling/SpellingPage';
import { SpellingSession } from './features/spelling/SpellingSession';
import { AlphabetPlayer } from './features/spelling/AlphabetPlayer';
import { SentencesPage } from './features/sentences/SentencesPage';
import { SentenceSession } from './features/sentences/SentenceSession';
import { StoriesPage } from './features/stories/StoriesPage';
import { StoryPlayer } from './features/stories/StoryPlayer';
import { SignRowPage } from './features/signrow/SignRowPage';
import { PlayroomPage } from './features/playroom/PlayroomPage';
import { ListEditorPage } from './features/playroom/ListEditorPage';
import { SharedListPage } from './features/playroom/SharedListPage';
import { ListsPage } from './features/lists/ListsPage';
import { LexiconPage } from './features/lexicon/LexiconPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { HelpPage } from './features/settings/HelpPage';
import { GrammarPage } from './features/grammar/GrammarPage';
import { LessonPage } from './features/grammar/LessonPage';
import { ExercisePage } from './features/grammar/ExercisePage';

export function App() {
  const library = useAsync(loadLibrary);
  useThemeAttribute();

  if (library.error) {
    return (
      <main className="main">
        <LoadError message={library.error} retry={library.retry} />
      </main>
    );
  }
  if (!library.data) return <Splash />;

  return (
    <LibraryContext.Provider value={library.data}>
      <ForgetLetters letterIds={library.data.letterIds} />
      <HashRouter>
        <Shell />
      </HashRouter>
    </LibraryContext.Provider>
  );
}

/**
 * Bokstäverna övas bara med handalfabetet under Bokstavering och hör inte till Lär mig/Kan.
 * Framsteg för dem (från tidigare versioner, gamla ordlistor eller en import) tas bort.
 */
function ForgetLetters({ letterIds }: { letterIds: Set<string> }) {
  const words = useStore((s) => s.words);
  const forgetWords = useStore((s) => s.forgetWords);
  useEffect(() => {
    forgetWords(letterIds);
  }, [words, letterIds, forgetWords]);
  return null;
}

function useThemeAttribute() {
  const theme = useStore((s) => s.settings.theme);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = theme;
  }, [theme]);
}

function Splash() {
  return (
    <div className="splash">
      <BrandMark className="splash__mark" />
      <p className="splash__name">TSP Skolan</p>
      <Spinner label="Laddar ord och övningar" />
    </div>
  );
}

/** Vyer där navigeringen göms så att övningen får hela skärmen. */
const FOCUS_ROUTES = ['/ova/:mode', '/bokstavering/alfabetet', '/bokstavering/:speed/:range', '/meningar/:level', '/berattelser/:id', '/tecken/:id', '/valkommen', '/grammatik/:lesson/ova'];

const NAV: { to: string; label: string; icon: IconName; match: string[] }[] = [
  { to: '/', label: 'Öva', icon: 'practice', match: ['/', '/bokstavering/*', '/meningar/*', '/berattelser/*', '/tecken/*', '/lekrummet/*', '/delad'] },
  { to: '/listor', label: 'Ordlistor', icon: 'lists', match: ['/listor/*'] },
  { to: '/lexikon', label: 'Lexikon', icon: 'book', match: ['/lexikon/*'] },
  { to: '/grammatik', label: 'Grammatik', icon: 'grammar', match: ['/grammatik/*'] },
  { to: '/installningar', label: 'Inställningar', icon: 'settings', match: ['/installningar/*', '/hjalp'] },
];

function Shell() {
  const { pathname } = useLocation();
  const focus = FOCUS_ROUTES.some((p) => matchPath(p, pathname));
  const guideSeen = useStore((s) => s.guideSeen);
  const hasWords = useStore((s) => Object.keys(s.words).length > 0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={`shell${focus ? ' shell--focus' : ''}`}>
      {!focus && (
        <nav className="nav" aria-label="Huvudmeny">
          <NavLink to="/" className="nav__brand">
            <BrandMark className="brand-mark" />
            TSP Skolan
          </NavLink>
          {NAV.map((item) => {
            const active = item.match.some((p) => matchPath(p, pathname));
            return (
              <NavLink key={item.to} to={item.to} className="nav__link" aria-current={active ? 'page' : undefined}>
                <span className="nav__icon">
                  <Icon name={item.icon} />
                </span>
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      )}

      <Routes>
        <Route path="/" element={!guideSeen && !hasWords ? <Navigate to="/valkommen" replace /> : <HomePage />} />
        <Route path="/valkommen" element={<WelcomePage />} />
        <Route path="/ova/:mode" element={<PracticePage />} />
        <Route path="/bokstavering" element={<SpellingPage />} />
        <Route path="/bokstavering/alfabetet" element={<AlphabetPlayer />} />
        <Route path="/bokstavering/:speed/:range" element={<SpellingSession />} />
        <Route path="/meningar" element={<SentencesPage />} />
        <Route path="/meningar/:level" element={<SentenceSession />} />
        <Route path="/berattelser" element={<StoriesPage />} />
        <Route path="/berattelser/:id" element={<StoryPlayer />} />
        <Route path="/tecken" element={<StoriesPage exercise />} />
        <Route path="/tecken/:id" element={<SignRowPage />} />
        <Route path="/lekrummet" element={<PlayroomPage />} />
        <Route path="/lekrummet/ny" element={<ListEditorPage />} />
        <Route path="/lekrummet/:id" element={<ListEditorPage />} />
        <Route path="/delad" element={<SharedListPage />} />
        <Route path="/listor" element={<ListsPage />} />
        <Route path="/listor/:tab" element={<ListsPage />} />
        <Route path="/lexikon" element={<LexiconPage />} />
        <Route path="/grammatik" element={<GrammarPage />} />
        <Route path="/grammatik/:lesson" element={<LessonPage />} />
        <Route path="/grammatik/:lesson/ova" element={<ExercisePage />} />
        <Route path="/installningar" element={<SettingsPage />} />
        <Route path="/hjalp" element={<HelpPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <WordSheetHost />
      <Toast />
    </div>
  );
}

function Toast() {
  const message = useToast((s) => s.message);
  if (!message) return null;
  return (
    <div className="toast" role="status">
      {message}
    </div>
  );
}
