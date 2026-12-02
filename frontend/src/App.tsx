import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { AuthProvider } from '@/context/AuthContext';
import { RealtimeProvider } from '@/context/SocketContext';
import { Landing } from '@/pages/Landing';
import { Onboarding } from '@/pages/Onboarding';
import { Layout } from '@/components/Layout';
import { Dashboard } from '@/pages/Dashboard';
import { ActiveMembers } from '@/pages/ActiveMembers';
import { Confessions } from '@/pages/Confessions';
import { Announcements } from '@/pages/Announcements';
import { Settings } from '@/pages/Settings';
import { PrivateMessages } from '@/pages/PrivateMessages';
import { AdminDashboard } from '@/pages/AdminDashboard';
import { CampusAccessGate } from '@/components/CampusAccessGate';

function ProtectedRoute({
  children,
  adminOnly = false,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
}) {
  const { isAuthenticated, isLoading, isAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/onboarding" replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <CampusAccessGate>
          <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route
              path="/dashboard/*"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Routes>
                      <Route index element={<Dashboard />} />
                      <Route path="department" element={<Dashboard />} />
                      <Route path="year" element={<Dashboard />} />
                      <Route path="members" element={<ActiveMembers />} />
                      <Route path="confessions" element={<Confessions />} />
                      <Route path="announcements" element={<Announcements />} />
                      <Route path="dm" element={<PrivateMessages />} />
                      <Route path="settings" element={<Settings />} />
                      <Route
                        path="admin"
                        element={
                          <ProtectedRoute adminOnly>
                            <AdminDashboard />
                          </ProtectedRoute>
                        }
                      />
                    </Routes>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </CampusAccessGate>
      </RealtimeProvider>
    </AuthProvider>
  );
}

export default App;
