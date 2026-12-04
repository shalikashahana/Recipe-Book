import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SmoothScrollProvider } from './hooks/useSmoothScroll';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Entrance } from './pages/Entrance';
import { Landing } from './pages/Landing';
import { Library } from './pages/Library';
import { RecipeDetail } from './pages/RecipeDetail';
import { DesignSystem } from './pages/DesignSystem';
import { AuthTest } from './pages/AuthTest';
import { NotFound } from './pages/NotFound';

function AppRoutes() {
  return (
    <SmoothScrollProvider>
      <Routes>
        <Route path="/" element={<Entrance />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Landing />
            </ProtectedRoute>
          }
        />
        <Route path="/library" element={<Library />} />
        <Route path="/recipes/:slug" element={<RecipeDetail />} />
        <Route path="/design" element={<DesignSystem />} />
        {/* TODO: remove or admin-protect this page before deploying */}
        <Route path="/auth-test" element={<AuthTest />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </SmoothScrollProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
