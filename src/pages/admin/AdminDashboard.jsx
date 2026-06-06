// src/pages/admin/AdminDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import AdminSidebar from '../../components/AdminSidebar';
import '../../styles/OwnerDashboard.css';
import '../../styles/app.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [stats, setStats] = useState(null);

  const userId = sessionStorage.getItem('userId');
  const userRole = sessionStorage.getItem('userRole');

  // تحديد التحية
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('صباح الخير');
    else if (hour < 18) setGreeting('مساء الخير');
    else setGreeting('مساء النور');
  }, []);

  // التحقق من صلاحية المشرف وجلب البيانات
  useEffect(() => {
    const fetchData = async () => {
      if (!userId) {
        navigate('/login');
        return;
      }

      if (userRole !== 'admin' && userRole !== 'owner') {
        navigate('/dashboard');
        return;
      }

      try {
        const { data: user } = await supabase
          .from('users')
          .select('*')
          .eq('uid', userId)
          .single();
        if (user) setUserData(user);

        const { data: tournaments } = await supabase
          .from('tournaments')
          .select('waiting_list');
        const { data: users } = await supabase.from('users').select('uid');

        setStats({
          totalTournaments: tournaments?.length || 0,
          totalUsers: users?.length || 0,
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
  }, [userId, userRole, navigate]);

  const handleLogout = async () => {
    await auth.signOut();
    sessionStorage.clear();
    navigate('/login');
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0a0c14',
        }}
      >
        <div className="loading-spinner" />
      </div>
    );
  }

  const getAvatarUrl = (avatar, name) => {
    if (avatar) return avatar;
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&name=${encodeURIComponent(name?.substring(0, 2) || 'U')}`;
  };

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
                <h2
                  style={{
                    color: '#fff',
                    margin: 0,
                    fontSize: 18,
                    fontWeight: 700,
                  }}
                >
                  🛡️ لوحة المشرف
                </h2>
              </div>
            </header>
            <div className="owner-content">
              {loading ? (
                <div
                  className="tournament-loading"
                  style={{ padding: 80, textAlign: 'center' }}
                >
                  <div className="loading-spinner" />
                </div>
              ) : (
                <div className="owner-chat-panel" style={{ padding: 24 }}>
                  {/* بطاقة الترحيب */}
                  <div
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(0,0,0,0))',
                      border: '1px solid rgba(16,185,129,0.25)',
                      borderRadius: 24,
                      padding: 32,
                      marginBottom: 24,
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 48, marginBottom: 12 }}>🛡️</div>
                    <h1
                      style={{
                        fontSize: 24,
                        fontWeight: 700,
                        color: '#fff',
                        marginBottom: 8,
                      }}
                    >
                      {greeting}،{' '}
                      <span style={{ color: '#10b981' }}>
                        {userData?.name || 'المشرف'}
                      </span>
                      !
                    </h1>
                    <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)' }}>
                      مرحباً بك في لوحة تحكم المشرف
                    </p>
                  </div>

                  {/* إحصائيات سريعة */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: 16,
                      marginBottom: 24,
                    }}
                  >
                    {[
                      {
                        icon: '🏆',
                        label: 'إجمالي البطولات',
                        value: stats?.totalTournaments || 0,
                        color: '#f5c518',
                      },
                      {
                        icon: '👥',
                        label: 'إجمالي المستخدمين',
                        value: stats?.totalUsers || 0,
                        color: '#10b981',
                      },
                      {
                        icon: '⏳',
                        label: 'طلبات الانتظار',
                        value: stats?.pendingRequests || 0,
                        color: '#3b82f6',
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        style={{
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.06)',
                          borderRadius: 16,
                          padding: 20,
                          textAlign: 'center',
                        }}
                      >
                        <div style={{ fontSize: 32, marginBottom: 8 }}>
                          {item.icon}
                        </div>
                        <div
                          style={{
                            fontSize: 28,
                            fontWeight: 700,
                            color: item.color,
                          }}
                        >
                          {item.value}
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            color: 'rgba(255,255,255,0.5)',
                            marginTop: 4,
                          }}
                        >
                          {item.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* روابط سريعة */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: 12,
                    }}
                  >
                    {[
                      {
                        icon: '➕',
                        label: 'إنشاء بطولة',
                        path: '/owner/create',
                        color: '#f5c518',
                      },
                      {
                        icon: '🏆',
                        label: 'إدارة البطولات',
                        path: '/owner/tournaments',
                        color: '#10b981',
                      },
                      {
                        icon: '👥',
                        label: 'المستخدمين',
                        path: '/owner/users',
                        color: '#3b82f6',
                      },
                      {
                        icon: '🥇',
                        label: 'المتصدرين',
                        path: '/owner/leaderboard',
                        color: '#8b5cf6',
                      },
                      {
                        icon: '💬',
                        label: 'الدردشة',
                        path: '/owner/chat',
                        color: '#ec4899',
                      },
                      {
                        icon: '📊',
                        label: 'الإحصائيات',
                        path: '/owner/statistics',
                        color: '#f59e0b',
                      },
                      {
                        icon: '⚙️',
                        label: 'الإعدادات',
                        path: '/owner/settings',
                        color: '#6b7280',
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        onClick={() => navigate(item.path)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          padding: '14px 16px',
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.06)',
                          borderRadius: 14,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.background =
                            'rgba(255,255,255,0.07)')
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.background =
                            'rgba(255,255,255,0.03)')
                        }
                      >
                        <span style={{ fontSize: 24 }}>{item.icon}</span>
                        <span
                          style={{
                            color: '#fff',
                            fontWeight: 600,
                            fontSize: 14,
                          }}
                        >
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
