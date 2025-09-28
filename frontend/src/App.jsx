import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import TestStart from './pages/TestStart';
import TestTaking from './pages/TestTaking';
import TestResults from './pages/TestResults';
import Statistics from './pages/Statistics';
import AdminUsers from './pages/AdminUsers';
import AdminQuestions from './pages/AdminQuestions';
import TeacherQuestions from './pages/TeacherQuestions';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import Navbar from './components/Navbar';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-neutral-50">
          <Navbar />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Home />} />
              <Route
                path="/prijava"
                element={
                  <PublicRoute>
                    <Login />
                  </PublicRoute>
                }
              />
              <Route
                path="/registracija"
                element={
                  <PublicRoute>
                    <Register />
                  </PublicRoute>
                }
              />
              <Route
                path="/podesavanja"
                element={
                  <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                    <Settings />
                  </ProtectedRoute>
                }
              />

              {/* Protected student routes */}
              <Route
                path="/profil"
                element={
                  <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/test/start"
                element={
                  <ProtectedRoute roles={['student']}>
                    <TestStart />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/test/:testId"
                element={
                  <ProtectedRoute roles={['student']}>
                    <TestTaking />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/test/:testId/rezultati"
                element={
                  <ProtectedRoute roles={['student']}>
                    <TestResults />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/statistika"
                element={
                  <ProtectedRoute roles={['student']}>
                    <Statistics />
                  </ProtectedRoute>
                }
              />

              {/* Protected teacher routes */}
              <Route
                path="/nastavnik/pitanja"
                element={
                  <ProtectedRoute roles={['teacher', 'admin']}>
                    <TeacherQuestions />
                  </ProtectedRoute>
                }
              />

              {/* Protected admin routes */}
              <Route
                path="/admin/korisnici"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminUsers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/pitanja"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminQuestions />
                  </ProtectedRoute>
                }
              />

              {/* Catch all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
