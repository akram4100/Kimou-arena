// src/pages/admin/OwnerUsers.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import AdminSidebar from '../../components/AdminSidebar';
import '../../styles/OwnerDashboard.css';
import '../../styles/app.css';

const OwnerUsers = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState(null);

  const userId = sessionStorage.getItem('userId');

  useEffect(() => {
    const fetchData = async () => {
      if (!userId) {
        navigate('/login');
        return;
      }
      try {
        const { data: user } = await supabase
          .from('users')
          .select('*')
          .eq('uid', userId)
          .single();
        if (user) setUserData(user);
        if (user?.role !== 'owner') {
          navigate('/dashboard');
          return;
        }

        const { data: users } = await supabase
          .from('users')
          .select(
            'uid, name, gamertag, avatar, level, role, total_points, email, created_at',
          )
          .order('created_at', { ascending: false });
        if (users) setAllUsers(users);

        const { data: tournaments } = await supabase
          .from('tournaments')
          .select('waiting_list');
        setStats({
          totalUsers: users?.length || 0,
          totalTournaments: tournaments?.length || 0,
          pendingRequests:
            tournaments?.reduce(
              (s, t) => s + (t.waiting_list?.length || 0),
              0,
            ) || 0,
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userId, navigate]);

  const handleLogout = async () => {
    await auth.signOut();
    sessionStorage.clear();
    navigate('/login');
  };

  const getAvatarUrl = (avatar, name) => {
    if (avatar && avatar !== 'null' && avatar !== 'undefined') return avatar;
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&name=${encodeURIComponent((name || 'U').substring(0, 2))}`;
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'owner':
        return { text: '👑 مالك', color: '#f5c518' };
      case 'admin':
        return { text: '🛡️ مشرف', color: '#10b981' };
      default:
        return { text: '🎯 لاعب', color: '#8a8faa' };
    }
  };

  const filtered = allUsers.filter(
    (u) =>
      !searchTerm ||
      u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.gamertag?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div
      className="owner-page"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="owner-page-overlay">
        <div className="owner-layout">
          <AdminSidebar
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            userData={userData}
            onLogout={handleLogout}
            stats={stats}
          />
          <main className={`owner-main ${sidebarOpen ? 'blurred' : ''}`}>
            <header className="owner-header">
              <div className="owner-header-left">
                <button
                  className="owner-sidebar-toggle"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="فتح القائمة"
                >
                  <span className="toggle-bar" />
                  <span className="toggle-bar" />
                  <span className="toggle-bar" />
                </button>
                <div className="owner-search-wrap">
                  <div className="owner-search-input-wrap">
                    <span className="owner-search-icon">🔍</span>
                    <input
                      type="text"
                      className="owner-search-input"
                      placeholder="ابحث عن مستخدم..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>
                {allUsers.length} مستخدم
              </span>
            </header>
            <div className="owner-content">
              {loading ? (
                <div
                  className="tournament-loading"
                  style={{ padding: 80, textAlign: 'center' }}
                >
                  <div className="loading-spinner" />
                  <p
                    style={{
                      color: 'rgba(255,255,255,0.5)',
                      fontSize: 14,
                      marginTop: 12,
                    }}
                  >
                    جاري التحميل...
                  </p>
                </div>
              ) : (
                <div className="owner-chat-panel">
                  <div
                    style={{
                      padding: '16px 20px',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <h3
                      style={{
                        color: '#fff',
                        margin: 0,
                        fontSize: 16,
                        fontWeight: 700,
                      }}
                    >
                      👥 جميع المستخدمين
                    </h3>
                    <span
                      style={{
                        color: 'var(--gold)',
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {filtered.length} مستخدم
                    </span>
                  </div>
                  {filtered.length === 0 ? (
                    <div className="ocp-empty">
                      <span className="ocp-empty-icon">🔍</span>
                      <p>لا يوجد مستخدمين</p>
                    </div>
                  ) : (
                    filtered.map((user) => {
                      const roleBadge = getRoleBadge(user.role);
                      return (
                        <div
                          key={user.uid}
                          className="owner-list-item"
                          onClick={() => navigate(`/player/${user.uid}`)}
                        >
                          <img
                            className="owner-list-user-avatar"
                            src={getAvatarUrl(
                              user.avatar,
                              user.name || user.gamertag,
                            )}
                            alt=""
                          />
                          <div className="owner-list-user-info">
                            <div className="owner-list-user-name">
                              {user.name || user.gamertag}
                            </div>
                            <div className="owner-list-user-gamertag">
                              @{user.gamertag} • {user.email || '—'}
                            </div>
                          </div>
                          <div
                            className="owner-list-badge"
                            style={{
                              background: `${roleBadge.color}15`,
                              color: roleBadge.color,
                            }}
                          >
                            {roleBadge.text}
                          </div>
                          <div className="owner-list-points">
                            {user.total_points?.toLocaleString() || 0} pts
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default OwnerUsers;
