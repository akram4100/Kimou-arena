// src/pages/admin/OwnerStatistics.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import AdminSidebar from '../../components/AdminSidebar';
import '../../styles/OwnerDashboard.css';
import '../../styles/app.css';

const OwnerStatistics = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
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

        const { data: tournaments } = await supabase
          .from('tournaments')
          .select('*');
        const { data: users } = await supabase.from('users').select('uid');
        const { data: payments } = await supabase
          .from('payment_logs')
          .select('amount, status');

        const s = {
          totalTournaments: tournaments?.length || 0,
          activeTournaments:
            tournaments?.filter((t) => t.status === 'active').length || 0,
          totalUsers: users?.length || 0,
          totalRevenue:
            payments
              ?.filter((p) => p.status === 'completed')
              .reduce((s, p) => s + (p.amount || 0), 0) || 0,
          pendingRequests:
            tournaments?.reduce(
              (s, t) => s + (t.waiting_list?.length || 0),
              0,
            ) || 0,
          totalUsers2: users?.length || 0,
        };
        setStats(s);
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
                  📊 الإحصاءات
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
                <>
                  <div className="owner-stats-grid">
                    <div className="owner-stat-card">
                      <div className="owner-stat-icon">🏆</div>
                      <div className="owner-stat-number">
                        {stats?.totalTournaments || 0}
                      </div>
                      <div className="owner-stat-label">إجمالي البطولات</div>
                    </div>
                    <div className="owner-stat-card">
                      <div className="owner-stat-icon">🎯</div>
                      <div className="owner-stat-number">
                        {stats?.activeTournaments || 0}
                      </div>
                      <div className="owner-stat-label">بطولات نشطة</div>
                    </div>
                    <div className="owner-stat-card">
                      <div className="owner-stat-icon">👥</div>
                      <div className="owner-stat-number">
                        {stats?.totalUsers || 0}
                      </div>
                      <div className="owner-stat-label">إجمالي المستخدمين</div>
                    </div>
                    <div className="owner-stat-card">
                      <div className="owner-stat-icon">💰</div>
                      <div className="owner-stat-number">
                        {stats?.totalRevenue?.toLocaleString() || 0} $
                      </div>
                      <div className="owner-stat-label">إجمالي الإيرادات</div>
                    </div>
                  </div>

                  <div
                    className="owner-chat-panel"
                    style={{ padding: 40, textAlign: 'center' }}
                  >
                    <div style={{ fontSize: 48, marginBottom: 16 }}>📈</div>
                    <h3
                      style={{ color: '#fff', margin: '0 0 8px', fontSize: 20 }}
                    >
                      إحصائيات المنصة
                    </h3>
                    <p
                      style={{
                        color: 'rgba(255,255,255,0.5)',
                        fontSize: 14,
                        margin: 0,
                      }}
                    >
                      هنا يمكنك عرض إحصائيات مفصلة عن المنصة والبطولات
                      والمستخدمين
                    </p>
                  </div>
                </>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default OwnerStatistics;
