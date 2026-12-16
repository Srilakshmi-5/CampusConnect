import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastContainer } from './components/Toast';
import { AuthProvider } from './context/AuthContext';
import { OpportunityProvider } from './context/OpportunityContext';
import { AboutContactPage } from './pages/AboutContactPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { OpportunityDetailsPage } from './pages/OpportunityDetailsPage';
import { SavedOpportunitiesPage } from './pages/SavedOpportunitiesPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OpportunityProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route
                  path="/opportunities/:id"
                  element={<OpportunityDetailsPage />}
                />
                <Route path="/saved" element={<SavedOpportunitiesPage />} />
                <Route path="/about" element={<AboutContactPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <StudentDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
            <ToastContainer />
          </div>
        </OpportunityProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
