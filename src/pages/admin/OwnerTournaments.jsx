// src/pages/admin/OwnerTournaments.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import AdminSidebar from '../../components/AdminSidebar';
import '../../styles/OwnerDashboard.css';
import '../../styles/app.css';

const OwnerTournaments = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [allTournaments, setAllTournaments] = useState([]);
  const [stats, setStats] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');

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
          .select('*')
          .order('created_at', { ascending: false });
        if (tournaments) {
          setAllTournaments(tournaments);
          setStats({
            totalTournaments: tournaments.length,
            totalUsers: 0,
            pendingRequests: tournaments.reduce(
              (s, t) => s + (t.waiting_list?.length || 0),
              0,
            ),
          });
        }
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

  const getStatusClass = (status) => {
    switch (status) {
      case 'active':
        return 'status-active';
      case 'upcoming':
      case 'pending':
        return 'status-upcoming';
      case 'completed':
        return 'status-completed';
      default:
        return '';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'active':
        return '🟢 نشطة';
      case 'upcoming':
      case 'pending':
        return '🟡 قادمة';
      case 'completed':
        return '⚫ منتهية';
      default:
        return status || '—';
    }
  };

  const filtered =
    filterStatus === 'all'
      ? allTournaments
      : allTournaments.filter((t) => t.status === filterStatus);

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
                  🏆 البطولات
                </h2>
              </div>
              <button
                className="owner-create-btn"
                onClick={() => navigate('/owner/create')}
              >
                ✨ إنشاء بطولة
              </button>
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
                  {/* شريط التصفية */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      marginBottom: 20,
                      flexWrap: 'wrap',
                    }}
                  >
                    {[
                      { id: 'all', label: 'الكل', color: '#60a5fa' },
                      { id: 'active', label: 'نشطة', color: '#2ecc71' },
                      { id: 'pending', label: 'قادمة', color: '#f5c518' },
                      { id: 'upcoming', label: 'قادمة', color: '#f5c518' },
                      { id: 'completed', label: 'منتهية', color: '#8a8faa' },
                    ]
                      .filter(
                        (f, i, arr) =>
                          arr.findIndex((x) => x.id === f.id) === i,
                      )
                      .map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setFilterStatus(f.id)}
                          style={{
                            padding: '8px 16px',
                            borderRadius: 20,
                            border: `1px solid ${filterStatus === f.id ? f.color : 'rgba(255,255,255,0.08)'}`,
                            background:
                              filterStatus === f.id
                                ? `${f.color}20`
                                : 'rgba(255,255,255,0.03)',
                            color:
                              filterStatus === f.id
                                ? f.color
                                : 'rgba(255,255,255,0.6)',
                            fontSize: 13,
                            fontWeight: 600,
                            fontFamily: 'inherit',
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                          }}
                        >
                          {f.label}{' '}
                          {f.id === 'all'
                            ? `(${allTournaments.length})`
                            : `(${allTournaments.filter((t) => t.status === f.id || (f.id === 'pending' && t.status === 'upcoming')).length})`}
                        </button>
                      ))}
                  </div>

                  {/* قائمة البطولات */}
                  {filtered.length === 0 ? (
                    <div className="owner-chat-panel">
                      <div className="ocp-empty">
                        <span className="ocp-empty-icon">🏆</span>
                        <p>لا توجد بطولات</p>
                        <button
                          onClick={() => navigate('/owner/create')}
                          style={{
                            marginTop: 12,
                            padding: '10px 24px',
                            background:
                              'linear-gradient(135deg, var(--gold), var(--gold-dark))',
                            border: 'none',
                            borderRadius: 10,
                            color: '#000',
                            fontWeight: 700,
                            fontSize: 14,
                            fontFamily: 'inherit',
                            cursor: 'pointer',
                          }}
                        >
                          ✨ إنشاء أول بطولة
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="owner-chat-panel">
                      {/* رأس الجدول */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 80px 100px 120px 80px',
                          gap: 8,
                          padding: '12px 20px',
                          borderBottom: '1px solid var(--border)',
                          background: 'rgba(0,0,0,0.15)',
                          fontSize: 12,
                          color: 'rgba(255,255,255,0.4)',
                          fontWeight: 600,
                        }}
                      >
                        <span>اسم البطولة</span>
                        <span style={{ textAlign: 'center' }}>
                          {'المشاركون'}
                        </span>
                        <span style={{ textAlign: 'center' }}>{'الحالة'}</span>
                        <span style={{ textAlign: 'center' }}>{'التاريخ'}</span>
                        <span style={{ textAlign: 'center' }}>
                          {'الإجراءات'}
                        </span>
                      </div>

                      {filtered.map((t) => (
                        <div
                          key={t.id}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 80px 100px 120px 80px',
                            gap: 8,
                            padding: '14px 20px',
                            borderBottom: '1px solid rgba(255,255,255,0.04)',
                            alignItems: 'center',
                            transition: 'background 0.2s',
                            cursor: 'pointer',
                          }}
                          onClick={() =>
                            navigate(`/tournament/${t.tournament_id || t.id}`)
                          }
                        >
                          <div>
                            <div
                              style={{
                                color: '#fff',
                                fontWeight: 600,
                                fontSize: 14,
                              }}
                            >
                              {t.title}
                            </div>
                            <div
                              style={{
                                color: 'rgba(255,255,255,0.35)',
                                fontSize: 11,
                                marginTop: 2,
                              }}
                            >
                              {t.game_type || 'بلياردو'} •{' '}
                              {t.tournament_type || t.type || 'دوري'}
                            </div>
                          </div>
                          <div
                            style={{
                              textAlign: 'center',
                              color: '#fff',
                              fontSize: 14,
                              fontWeight: 600,
                            }}
                          >
                            {t.current_players || t.participants?.length || 0}/
                            {t.max_players || 32}
                          </div>
                          <div style={{ textAlign: 'center' }}>
                            <span
                              className={getStatusClass(t.status)}
                              style={{
                                padding: '4px 10px',
                                borderRadius: 20,
                                fontSize: 11,
                                fontWeight: 600,
                              }}
                            >
                              {getStatusText(t.status)}
                            </span>
                          </div>
                          <div
                            style={{
                              textAlign: 'center',
                              color: 'rgba(255,255,255,0.5)',
                              fontSize: 12,
                            }}
                          >
                            {t.created_at
                              ? new Date(t.created_at).toLocaleDateString(
                                  'ar-EG',
                                )
                              : '—'}
                          </div>
                          <div
                            style={{
                              textAlign: 'center',
                              display: 'flex',
                              gap: 4,
                              justifyContent: 'center',
                            }}
                          >
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(
                                  `/tournament-chat/${t.tournament_id || t.id}`,
                                );
                              }}
                              style={{
                                width: 30,
                                height: 30,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'rgba(59,130,246,0.1)',
                                border: 'none',
                                borderRadius: 8,
                                fontSize: 14,
                                cursor: 'pointer',
                              }}
                              title="الدردشة"
                            >
                              💬
                            </button>
                          </div>
                        </div>
                      ))}

                      {/* ملخص الأعداد */}
                      <div
                        style={{
                          padding: '12px 20px',
                          borderTop: '1px solid var(--border)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12,
                          color: 'rgba(255,255,255,0.4)',
                        }}
                      >
                        <span>
                          إجمالي البطولات:{' '}
                          <strong style={{ color: 'var(--gold)' }}>
                            {allTournaments.length}
                          </strong>
                        </span>
                        <span>
                          طلبات الانتظار:{' '}
                          <strong style={{ color: '#ef4444' }}>
                            {allTournaments.reduce(
                              (s, t) => s + (t.waiting_list?.length || 0),
                              0,
                            )}
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default OwnerTournaments;
