import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Analytics from './pages/Analytics';
import Cars from './pages/Cars';
import Users from './pages/Users';
import Activity from './pages/Activity';
import Analysis from './pages/Analysis';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import Personalization from './pages/Personalization';
import AdvancedAnalytics from './pages/AdvancedAnalytics';
import UserProfile from './pages/UserProfile';
import CarDetail from './pages/CarDetail';
import Layout from './components/Layout';

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">Загрузка...</div>;
  }
  
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <Layout />
                </PrivateRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="cars" element={<Cars />} />
              <Route path="cars/:id" element={<CarDetail />} />
              <Route path="users" element={<Users />} />
              <Route path="activity" element={<Activity />} />
              <Route path="analysis" element={<Analysis />} />
              <Route path="personalization" element={<Personalization />} />
              <Route path="advanced-analytics" element={<AdvancedAnalytics />} />
              <Route path="users/:id" element={<UserProfile />} />
              <Route path="profile" element={<Profile />} />
              <Route path="admin" element={<AdminPanel />} />
            </Route>
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

