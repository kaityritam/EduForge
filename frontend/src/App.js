import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LandingPage from './components/LandingPage';
import Login from './components/Login';
import Signup from './components/Signup';
import Dashboard from './components/Dashboard';
import CourseSelection from './components/CourseSelection';
import CourseDetail from './components/CourseDetail';
import CustomCourseSetup from './components/CustomCourseSetup';   // NEW
import RoadmapView from './components/RoadmapView';
import './App.css';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-surface">
        <div className="flex items-center gap-3 rounded-full border border-black/[0.06] bg-white px-5 py-3 text-sm font-semibold text-ink-soft shadow-card">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-coral border-t-transparent" />
          Loading your workspace...
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" />;

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/courses" element={
            <ProtectedRoute>
              <CourseSelection />
            </ProtectedRoute>
          } />
          {/* NEW: unified setup page */}
          <Route path="/custom-course" element={
            <ProtectedRoute>
              <CustomCourseSetup />
            </ProtectedRoute>
          } />
          {/* Kept for backward compatibility; CourseSelection no longer navigates here */}
          <Route path="/course/:courseId" element={
            <ProtectedRoute>
              <CourseDetail />
            </ProtectedRoute>
          } />
          <Route path="/roadmap/:roadmapId" element={
            <ProtectedRoute>
              <RoadmapView />
            </ProtectedRoute>
          } />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
