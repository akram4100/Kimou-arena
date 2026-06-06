// src/pages/Dashboard.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import Sidebar from '../../components/Sidebar';
import '../../styles/app.css';

const Dashboard = () => {
  const navigate = useNavigate();
  const searchRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [allTournaments, setAllTournaments] = useState([]);
  const [userTournaments, setUserTournaments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications] = useState([
    {
      id: 1,
      text: '🎉 تم إضافة بطولة جديدة',
      time: 'منذ 5 دقائق',
      read: false,
    },
    {
      id: 2,
      text: '🏆 تهانينا! فزت في المباراة',
      time: 'منذ ساعة',
      read: false,
    },
    {
      id: 3,
      text: '⭐ تم ترقية مستواك إلى محترف',
      time: 'منذ يوم',
      read: true,
    },
  ]);

  const userId = sessionStorage.getItem('userId');
  const userRole = sessionStorage.getItem('userRole');

  const menuItems = [
    { id: 'dashboard', name: 'الرئيسية', icon: '🏠', path: '/dashboard' },
    { id: 'tournaments', name: 'البطولات', icon: '🏆', path: '/tournaments' },
    { id: 'statistics', name: 'الإحصائيات', icon: '📊', path: '/statistics' },
    { id: 'leaderboard', name: 'المتصدرين', icon: '🥇', path: '/leaderboard' },
    { id: 'profile', name: 'الملف الشخصي', icon: '👤', path: '/profile' },
    { id: 'settings', name: 'الإعدادات', icon: '⚙️', path: '/settings' },
    { id: 'support', name: 'دعم المطورين', icon: '💝', path: '/support' },
  ];

  // مراقبة التمرير
  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // تحديد التحية
  useEffect(() => {
    const h = new Date().getHours();
    if (h < 12) setGreeting('صباح الخير');
    else if (h < 18) setGreeting('مساء الخير');
    else setGreeting('مساء النور');
  }, []);

  // إغلاق السايدبار عند تغيير المسار
  useEffect(() => {
    setSidebarOpen(false);
    setShowNotifications(false);
    setShowSearch(false);
  }, [navigate]);

  // جلب البيانات
  useEffect(() => {
    const fetchData = async () => {
      if (!userId) {
        navigate('/login');
        return;
      }
      setLoading(true);
      try {
        const { data: user, error: ue } = await supabase
          .from('users')
          .select('*')
          .eq('uid', userId)
          .single();
        if (ue) throw ue;
        setUserData(user);

        const { data: tours } = await supabase
          .from('tournaments')
          .select('*')
          .order('created_at', { ascending: false });
        if (tours) setAllTournaments(tours.slice(0, 6));

        if (user?.tournaments?.length) {
          const { data: ut } = await supabase
            .from('tournaments')
            .select('*')
            .in('tournament_id', user.tournaments.slice(0, 3));
          if (ut) setUserTournaments(ut);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userId, navigate]);

  // البحث
  const handleSearch = useCallback(async () => {
    if (!searchTerm.trim() || searchTerm.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }
    try {
      const { data } = await supabase
        .from('users')
        .select('uid, name, gamertag, avatar, level, total_points, country')
        .eq('gamertag', searchTerm.trim())
        .limit(5);
      setSearchResults(data?.filter((u) => u.uid !== userId) || []);
      setShowSearchResults(true);
    } catch (err) {
      console.error(err);
    }
  }, [searchTerm, userId]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchTerm) handleSearch();
      else setShowSearchResults(false);
    }, 500);
    return () => clearTimeout(t);
  }, [searchTerm, handleSearch]);

  const viewPlayerProfile = (playerId) => {
    setShowSearchResults(false);
    setSearchTerm('');
    navigate(`/player/${playerId}`);
  };

  const handleLogout = async () => {
    await auth.signOut();
    sessionStorage.clear();
    navigate('/login');
  };

  const getAvatarUrl = (avatar, name) => {
    if (avatar && avatar !== 'null' && avatar !== 'undefined') return avatar;
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&bold=true&name=${encodeURIComponent((name || 'U').substring(0, 2))}`;
  };

  const stats = {
    matches: (userData?.wins || 0) + (userData?.losses || 0),
    wins: userData?.wins || 0,
    winRate: userData?.win_rate || 0,
    tournaments: userData?.tournaments?.length || 0,
    totalPoints: userData?.total_points || 0,
    ranking: userData?.ranking || '-',
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p className="loading-text">جاري التحميل...</p>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: `url(${backgroundImage}) center/cover fixed`,
      }}
    >
      <div
        style={{
          minHeight: '100vh',
          background:
            'linear-gradient(135deg, rgba(0,0,0,0.85), rgba(0,0,0,0.75))',
          backdropFilter: 'blur(4px)',
        }}
      >
        {/* الهيدر */}
        <header className="app-header">
          <div className="header-left">
            <button
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen(true)}
            >
              ☰
            </button>
            <div
              className="header-brand"
              onClick={() => navigate('/dashboard')}
            >
              <span className="header-brand-icon">🎱</span>
              <span className="header-brand-text">كيموارينا</span>
            </div>
          </div>
          <div className="header-right">
            <button
              className="header-icon-btn"
              onClick={() => setShowSearch(!showSearch)}
            >
              🔍
            </button>
            <div className="notif-wrapper">
              <button
                className="header-icon-btn"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                🔔
                {unreadCount > 0 && <span className="notification-dot" />}
              </button>
              {showNotifications && (
                <div className="notif-dropdown">
                  <div className="notif-header">
                    <span>الإشعارات</span>
                  </div>
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`notif-item ${!n.read ? 'unread' : ''}`}
                    >
                      <div className="notif-text">{n.text}</div>
                      <div className="notif-time">{n.time}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="header-avatar" onClick={() => navigate('/profile')}>
              <img
                src={getAvatarUrl(
                  userData?.avatar,
                  userData?.name || userData?.gamertag,
                )}
                alt=""
              />
            </div>
          </div>
        </header>

        {/* بحث الجوال */}
        {showSearch && (
          <div className="mobile-search-overlay" ref={searchRef}>
            <div className="mobile-search-bar">
              <input
                type="text"
                placeholder="ابحث بواسطة معرف التوب توب..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
              />
              <button
                className="mobile-search-close-btn"
                onClick={() => {
                  setShowSearch(false);
                  setSearchTerm('');
                }}
              >
                ✕
              </button>
            </div>
            {showSearchResults && (
              <div className="mobile-search-results">
                {searchResults.length > 0 ? (
                  searchResults.map((p) => (
                    <div
                      key={p.uid}
                      className="mobile-search-result"
                      onClick={() => {
                        setShowSearch(false);
                        navigate(`/player/${p.uid}`);
                      }}
                    >
                      <div className="search-result-avatar">
                        <img
                          src={getAvatarUrl(p.avatar, p.name || p.gamertag)}
                          alt=""
                        />
                      </div>
                      <div className="search-result-info">
                        <div className="search-result-name">
                          {p.name || p.gamertag}
                        </div>
                        <div className="search-result-gamertag">
                          @{p.gamertag}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="search-empty-state">
                    لم يتم العثور على لاعب
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* السايدبار */}
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          userData={userData}
          userRole={userRole}
          activeMenu={activeMenu}
          onMenuClick={setActiveMenu}
          onLogout={handleLogout}
          menuItems={menuItems}
        />

        <main className="main-content">
          <div className="main-content-inner">
            {/* بطاقة الترحيب */}
            <div className="welcome-card">
              <div>
                <h1 className="welcome-title">
                  {greeting}، <span>{userData?.name || 'اللاعب'}</span>!
                </h1>
                <p className="welcome-subtitle">جاهز للفوز اليوم؟ 🎯</p>
              </div>
              <div className="welcome-stats-row">
                <div className="welcome-stat">
                  <span className="welcome-stat-value">
                    {stats.totalPoints.toLocaleString()}
                  </span>
                  <span className="welcome-stat-label">نقطة</span>
                </div>
                <div className="welcome-stat">
                  <span className="welcome-stat-value">#{stats.ranking}</span>
                  <span className="welcome-stat-label">الترتيب</span>
                </div>
              </div>
            </div>

            {/* شبكة الإحصائيات */}
            <div className="stats-grid">
              <div
                className="stat-card"
                onClick={() => navigate('/tournaments')}
              >
                <div className="stat-icon-box">🏆</div>
                <div className="stat-info">
                  <span className="stat-number">{stats.tournaments}</span>
                  <span className="stat-name">بطولة</span>
                </div>
              </div>
              <div
                className="stat-card"
                onClick={() => navigate('/statistics')}
              >
                <div className="stat-icon-box">🎯</div>
                <div className="stat-info">
                  <span className="stat-number">{stats.matches}</span>
                  <span className="stat-name">مباراة</span>
                </div>
              </div>
              <div
                className="stat-card"
                onClick={() => navigate('/statistics')}
              >
                <div className="stat-icon-box">🏅</div>
                <div className="stat-info">
                  <span className="stat-number">{stats.wins}</span>
                  <span className="stat-name">فوز</span>
                </div>
              </div>
              <div
                className="stat-card"
                onClick={() => navigate('/statistics')}
              >
                <div className="stat-icon-box">⭐</div>
                <div className="stat-info">
                  <span className="stat-number">{stats.winRate}%</span>
                  <span className="stat-name">نسبة الفوز</span>
                </div>
              </div>
            </div>

            {/* البطولات المسجلة */}
            <div className="section-block">
              <div className="section-header">
                <h2 className="section-title">بطولاتي القادمة</h2>
                <Link to="/tournaments" className="section-link">
                  عرض الكل ←
                </Link>
              </div>
              <div className="tournament-list">
                {userTournaments.length > 0 ? (
                  userTournaments.map((t) => (
                    <div
                      key={t.id}
                      className="tournament-card"
                      onClick={() => navigate(`/tournament/${t.id}`)}
                    >
                      <div
                        className={`tournament-badge ${t.status === 'active' ? 'active' : 'upcoming'}`}
                      >
                        {t.status === 'active' ? 'مفتوحة' : 'قادمة'}
                      </div>
                      <div className="tournament-card-icon">🏆</div>
                      <h3 className="tournament-card-title">{t.title}</h3>
                      <div className="tournament-card-details">
                        <span className="tournament-detail">
                          📅 {t.start_date}
                        </span>
                        <span className="tournament-detail">💰 {t.prize}</span>
                        <span className="tournament-detail">
                          👥 {t.current_players || 0}/{t.max_players || 32}
                        </span>
                      </div>
                      <button className="tournament-card-btn">تفاصيل</button>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">
                    <p>لا توجد بطولات قادمة</p>
                    <Link to="/tournaments">استكشف البطولات</Link>
                  </div>
                )}
              </div>
            </div>

            {/* البطولات المتاحة */}
            <div className="section-block">
              <div className="section-header">
                <h2 className="section-title">البطولات المتاحة</h2>
                <Link to="/tournaments" className="section-link">
                  عرض الكل ←
                </Link>
              </div>
              <div className="tournament-list">
                {allTournaments.length > 0 ? (
                  allTournaments.map((t) => (
                    <div
                      key={t.id}
                      className="tournament-card"
                      onClick={() => navigate(`/tournament/${t.id}`)}
                    >
                      <div className={`tournament-badge ${t.status}`}>
                        {t.status === 'active'
                          ? 'مفتوحة'
                          : t.status === 'upcoming'
                            ? 'قادمة'
                            : 'منتهية'}
                      </div>
                      <div className="tournament-card-icon">🏆</div>
                      <h3 className="tournament-card-title">{t.title}</h3>
                      <div className="tournament-card-details">
                        <span className="tournament-detail">
                          📅 {t.start_date}
                        </span>
                        <span className="tournament-detail">
                          📍 {t.location || 'عبر الإنترنت'}
                        </span>
                        <span className="tournament-detail">💰 {t.prize}</span>
                      </div>
                      <button className="tournament-card-btn">تفاصيل</button>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">لا توجد بطولات متاحة حالياً</div>
                )}
              </div>
            </div>
          </div>
        </main>

        {showBackToTop && (
          <button
            className="back-to-top-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            ↑
          </button>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
