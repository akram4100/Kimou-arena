import React, { useState, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import ResetPassword from './pages/components/ResetPassword';
import Dashboard from './pages/users/Dashboard';
import Tournament from './pages/users/Tournament';
import Statistics from './pages/users/Statistics';
import Leaderboard from './pages/users/Leaderboard';
import Profile from './pages/users/Profile';
import Settings from './pages/users/Settings';
import PlayerProfile from './pages/components/PlayerProfile';
import SupportDev from './pages/users/SupportDev';
import OwnerDashboard from './pages/admin/OwnerDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import CreateEvent from './pages/admin/CreateEvent';
import OwnerStatistics from './pages/admin/OwnerStatistics';
import OwnerLeaderboard from './pages/admin/OwnerLeaderboard';
import OwnerUsers from './pages/admin/OwnerUsers';
import OwnerChat from './pages/admin/OwnerChat';
import OwnerSettings from './pages/admin/OwnerSettings';
import OwnerTournaments from './pages/admin/OwnerTournaments';
import TournamentChat from './pages/users/TournamentChat';
import Sidebar from './components/Sidebar';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userRole, setUserRole] = useState('user'); // Mock user role for now
  const [userData, setUserData] = useState({
    name: 'اسم المستخدم',
    gamertag: 'Gamertag123',
    avatar: '',
    level: 'Pro',
  }); // Mock user data
  const [activeMenu, setActiveMenu] = useState('dashboard');

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleLogout = () => {
    console.log('User logged out');
    // Implement actual logout logic here
    setUserRole(null); // Clear role on logout
    setUserData(null); // Clear user data on logout
    setSidebarOpen(false);
    // navigate to login or home
  };

  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [sidebarOpen]);

  // Define menu items based on roles
  const commonMenuItems = [
    { id: 'dashboard', name: 'الرئيسية', icon: '🏠', path: '/dashboard' },
    { id: 'tournaments', name: 'البطولات', icon: '🏆', path: '/tournaments' },
    { id: 'statistics', name: 'الإحصائيات', icon: '📈', path: '/statistics' },
    { id: 'leaderboard', name: 'المتصدرين', icon: '🏅', path: '/leaderboard' },
    { id: 'profile', name: 'الملف الشخصي', icon: '👤', path: '/profile' },
    { id: 'settings', name: 'الإعدادات', icon: '⚙️', path: '/settings' },
    { id: 'support', name: 'دعم المطورين', icon: '💝', path: '/support' },
  ];

  const adminMenuItems = [
    { id: 'dashboard', name: 'لوحة التحكم', icon: '📊' },
    { id: 'create-event', name: 'إنشاء حدث', icon: '➕' },
    { id: 'manage-users', name: 'إدارة المستخدمين', icon: '👥' },
    { id: 'manage-tournaments', name: 'إدارة البطولات', icon: '🏆' },
  ];

  const ownerMenuItems = [
    { id: 'dashboard', name: 'لوحة المالك', icon: '👑' },
    { id: 'create-event', name: 'إنشاء حدث', icon: '➕' },
    { id: 'manage-admins', name: 'إدارة المشرفين', icon: '🛡️' },
    { id: 'system-settings', name: 'إعدادات النظام', icon: '⚙️' },
  ];

  const getMenuItemsForRole = (role) => {
    if (role === 'owner') return ownerMenuItems;
    if (role === 'admin') return adminMenuItems;
    return commonMenuItems;
  };

  return (
    <Router>
      <div className="App">
        <Routes>
          {/* صفحات المصادقة */}
          <Route path="/register" element={<Register />} />
          <Route
            path="/login"
            element={
              <Login setUserRole={setUserRole} setUserData={setUserData} />
            }
          />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* الصفحات الرئيسية */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/tournaments" element={<Tournament />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/support" element={<SupportDev />} />
          <Route path="/player/:id" element={<PlayerProfile />} />
          <Route
            path="/tournament-chat/:tournamentId"
            element={<TournamentChat />}
          />
          <Route
            path="/tournament-chat/:tournamentId"
            element={<TournamentChat />}
          />
          <Route path="/owner-dashboard" element={<OwnerDashboard />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/owner/create" element={<CreateEvent />} />
          <Route path="/owner/tournaments" element={<OwnerTournaments />} />
          <Route path="/owner/statistics" element={<OwnerStatistics />} />
          <Route path="/owner/leaderboard" element={<OwnerLeaderboard />} />
          <Route path="/owner/users" element={<OwnerUsers />} />
          <Route path="/owner/chat" element={<OwnerChat />} />
          <Route path="/owner/settings" element={<OwnerSettings />} />

          {/* إعادة التوجيه الافتراضية */}
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
