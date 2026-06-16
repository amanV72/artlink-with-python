import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import useAuthStore from './store/authStore';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import MobileNav from './components/layout/MobileNav';
import RightSidebar from './components/layout/RightSidebar';
import Feed from './pages/Feed';
import Explore from './pages/Explore';
import Profile from './pages/Profile';
import Followers from './pages/Followers';
import Following from './pages/Following';
import Settings from './pages/Settings';
import Create from './pages/Create';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import Search from './pages/Search';
import SearchProfile from './pages/SearchProfile';
import Messages from './pages/Messages';
import Community from './pages/Community';
import OnboardingModal from './components/onboarding/OnboardingModal';
import './App.css';

/* Pages that show the right sidebar panel */
const WITH_RIGHT_SIDEBAR = ['/', '/explore'];

function ProtectedRoute({ children }) {
  const { isLoggedIn } = useAuthStore();
  const location = useLocation();
  if (!isLoggedIn) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  const { isLoggedIn } = useAuthStore();
  if (isLoggedIn) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { isLoggedIn, needsOnboarding, completeOnboarding } = useAuthStore();
  const location = useLocation();
  const isLogin = location.pathname === '/login';
  const showRight = WITH_RIGHT_SIDEBAR.includes(location.pathname);

  if (!isLoggedIn || isLogin) {
    return (
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
          {/* Keycloak OAuth callback — always accessible */}
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AnimatePresence>
    );
  }

  return (
    <>
      <div className="app-shell">
        <Sidebar />

        <div className="app-main">
          <Header />

          <div className="app-body">
            <div className="content-area">
              <AnimatePresence mode="wait">
                <Routes location={location} key={location.pathname}>
                  <Route path="/" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
                  <Route path="/explore" element={<ProtectedRoute><Explore /></ProtectedRoute>} />
                  <Route path="/create" element={<ProtectedRoute><Create /></ProtectedRoute>} />
                  <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
                  <Route path="/search-profile/:keycloakId" element={<ProtectedRoute><SearchProfile /></ProtectedRoute>} />
                  <Route path="/profile/:userId" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                  <Route path="/profile/:userId/followers" element={<ProtectedRoute><Followers /></ProtectedRoute>} />
                  <Route path="/profile/:userId/following" element={<ProtectedRoute><Following /></ProtectedRoute>} />
                  <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                  <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
                  <Route path="/community" element={<ProtectedRoute><Community /></ProtectedRoute>} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AnimatePresence>
            </div>

            {showRight && <RightSidebar />}
          </div>
        </div>

        <MobileNav />
      </div>

      {/* Onboarding modal — shown once after signup, mandatory */}
      {isLoggedIn && needsOnboarding && (
        <OnboardingModal onComplete={completeOnboarding} />
      )}
    </>
  );
}
