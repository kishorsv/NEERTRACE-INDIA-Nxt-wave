import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FloatingAssistantButton } from './components/FloatingAssistantButton';
import { AssistantChatModal } from './components/AssistantChatModal';
import {
  PageTransition,
  ScrollProgressBar,
  WaterLoader
} from './components/motion/MotionPrimitives';

// Pages
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { MapPage } from './pages/MapPage';
import { WaterPointsPage } from './pages/WaterPointsPage';
import { WaterPointDetailPage } from './pages/WaterPointDetailPage';
import { CitizenReportPage } from './pages/CitizenReportPage';
import { FieldWorkerPage } from './pages/FieldWorkerPage';
import { GovernancePage } from './pages/GovernancePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AssistantPage } from './pages/AssistantPage';
import { LoginPage } from './pages/LoginPage';

// Protected Route Guard
const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: string[];
}> = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <WaterLoader label="Authenticating civic session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 rounded-2xl glass-card text-center space-y-3">
        <h2 className="text-lg font-bold text-[#FF665C]">Access Restricted</h2>
        <p className="text-xs text-slate-300 leading-relaxed">
          Your active role (<span className="text-white font-mono">{user.role}</span>) lacks permission to access this module. Use the demo persona switcher in the header to change roles.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageTransition>
              <LandingPage />
            </PageTransition>
          }
        />
        <Route
          path="/dashboard"
          element={
            <PageTransition>
              <DashboardPage />
            </PageTransition>
          }
        />
        <Route
          path="/map"
          element={
            <PageTransition>
              <MapPage />
            </PageTransition>
          }
        />
        <Route
          path="/water-points"
          element={
            <PageTransition>
              <WaterPointsPage />
            </PageTransition>
          }
        />
        <Route
          path="/water-points/:id"
          element={
            <PageTransition>
              <WaterPointDetailPage />
            </PageTransition>
          }
        />
        <Route
          path="/report"
          element={
            <PageTransition>
              <CitizenReportPage />
            </PageTransition>
          }
        />
        <Route
          path="/assistant"
          element={
            <PageTransition>
              <AssistantPage />
            </PageTransition>
          }
        />
        <Route
          path="/field"
          element={
            <PageTransition>
              <ProtectedRoute allowedRoles={['FIELD_WORKER', 'OPERATIONS_MANAGER', 'SUPER_ADMIN']}>
                <FieldWorkerPage />
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/governance"
          element={
            <PageTransition>
              <ProtectedRoute allowedRoles={['OPERATIONS_MANAGER', 'SUPER_ADMIN']}>
                <GovernancePage />
              </ProtectedRoute>
            </PageTransition>
          }
        />
        <Route
          path="/analytics"
          element={
            <PageTransition>
              <AnalyticsPage />
            </PageTransition>
          }
        />
        <Route
          path="/login"
          element={
            <PageTransition>
              <LoginPage />
            </PageTransition>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

export const App: React.FC = () => {
  const [assistantModalOpen, setAssistantModalOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <LanguageProvider>
          <AuthProvider>
            <ScrollProgressBar />
            <div className="flex flex-col min-h-screen bg-[#071A2B] text-[#F7FBFF]">
              <Navbar />
              <main className="flex-1">
                <AnimatedRoutes />
              </main>
              <Footer />

              {/* Omnipresent Floating AI Assistant */}
              <FloatingAssistantButton
                isOpen={assistantModalOpen}
                onClick={() => setAssistantModalOpen(prev => !prev)}
              />
              <AssistantChatModal
                isOpen={assistantModalOpen}
                onClose={() => setAssistantModalOpen(false)}
              />
            </div>
          </AuthProvider>
        </LanguageProvider>
      </BrowserRouter>
    </MotionConfig>
  );
};

export default App;
