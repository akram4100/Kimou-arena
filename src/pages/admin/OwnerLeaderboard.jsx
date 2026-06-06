// src/pages/admin/OwnerLeaderboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import AdminSidebar from '../../components/AdminSidebar';
import '../../styles/OwnerDashboard.css';
import '../../styles/app.css';

const OwnerLeaderboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [topPlayers, setTopPlayers] = useState([]);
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

        const { data: players } = await supabase
          .from('users')
          .select('uid, name, gamertag, avatar, total_points, wins, level')
          .order('total_points', { ascending: false })
          .limit(50);
        if (players) setTopPlayers(players);

        const { data: tournaments } = await supabase
          .from('tournaments')
          .select('waiting_list');
        setStats({
          pendingRequests:
            tournaments?.reduce(
              (s, t) => s + (t.waiting_list?.length || 0),
              0,
            ) || 0,
          totalTournaments: tournaments?.length || 0,
          totalUsers: players?.length || 0,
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

  const getRankBadge = (index) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `#${index + 1}`;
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
                  🥇 ترتيب المتصدرين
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
                <div className="owner-chat-panel">
                  <div
                    style={{
                      padding: '16px 20px',
                      borderBottom: '1px solid var(--border)',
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
                      🏆 أفضل 50 لاعب
                    </h3>
                  </div>
                  {topPlayers.length === 0 ? (
                    <div className="ocp-empty">
                      <span className="ocp-empty-icon">🏆</span>
                      <p>لا يوجد لاعبين بعد</p>
                    </div>
                  ) : (
                    topPlayers.map((player, index) => (
                      <div
                        key={player.uid}
                        className="owner-list-item"
                        onClick={() => navigate(`/player/${player.uid}`)}
                      >
                        <span
                          style={{
                            width: 32,
                            height: 32,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: index < 3 ? 20 : 13,
                            fontWeight: 700,
                            color:
                              index < 3 ? undefined : 'rgba(255,255,255,0.5)',
                            background:
                              index < 3
                                ? 'rgba(245,197,24,0.1)'
                                : 'transparent',
                            borderRadius: 8,
                          }}
                        >
                          {getRankBadge(index)}
                        </span>
                        <img
                          className="owner-list-user-avatar"
                          src={getAvatarUrl(
                            player.avatar,
                            player.name || player.gamertag,
                          )}
                          alt=""
                        />
                        <div className="owner-list-user-info">
                          <div className="owner-list-user-name">
                            {player.name || player.gamertag}
                          </div>
                          <div className="owner-list-user-gamertag">
                            @{player.gamertag} • المستوى {player.level || 1}
                          </div>
                        </div>
                        <div style={{ textAlign: 'left' }}>
                          <div className="owner-list-points">
                            {player.total_points?.toLocaleString() || 0} pts
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: 'rgba(255,255,255,0.3)',
                            }}
                          >
                            {player.wins || 0} انتصارات
                          </div>
                        </div>
                      </div>
                    ))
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

export default OwnerLeaderboard;
