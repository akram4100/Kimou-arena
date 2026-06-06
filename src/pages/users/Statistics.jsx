// src/pages/Statistics.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import Sidebar from '../../components/Sidebar';
import '../../styles/Statistics.css';

const Statistics = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePeriod, setActivePeriod] = useState('all');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [selectedChart, setSelectedChart] = useState('performance');
  const [activeMenu, setActiveMenu] = useState('statistics');

  const userId = sessionStorage.getItem('userId');
  const userGamertag = sessionStorage.getItem('userGamertag');
  const userRole = sessionStorage.getItem('userRole');

  // مراقبة التمرير
  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // إغلاق القائمة الجانبية على الجوال عند التوجيه
  useEffect(() => {
    setSidebarOpen(false);
  }, [navigate]);

  // منع التمرير عندما يكون الـ sidebar مفتوحاً
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // تنظيف عند إلغاء المكون
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [sidebarOpen]);

  // جلب بيانات المستخدم
  useEffect(() => {
    const fetchUserData = async () => {
      if (!userId) {
        navigate('/login');
        return;
      }
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('uid', userId)
          .single();
        if (error) throw error;
        setUserData(data);
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [userId, navigate]);

  const getCurrentUserAvatar = () => {
    if (userData?.avatar) return userData.avatar;
    const encodedName = encodeURIComponent(
      (userData?.name || userGamertag || 'U').substring(0, 2),
    );
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&bold=true&name=${encodedName}`;
  };

  const stats = {
    total: {
      matches: (userData?.wins || 0) + (userData?.losses || 0),
      wins: userData?.wins || 0,
      losses: userData?.losses || 0,
      winRate: userData?.win_rate || 0,
      points: userData?.total_points || 0,
      tournaments: userData?.tournaments?.length || 0,
      achievements: userData?.achievements?.length || 0,
      longestStreak: userData?.longest_streak || 8,
      currentStreak: userData?.current_streak || 3,
      avgScore: 4.8,
      totalTime: '124 ساعة',
    },
    monthly: {
      matches: 28,
      wins: 22,
      losses: 4,
      winRate: 78.5,
      points: 1250,
      tournaments: 3,
      avgScore: 5.2,
    },
    weekly: {
      matches: 7,
      wins: 6,
      losses: 1,
      winRate: 85.7,
      points: 420,
      tournaments: 1,
      avgScore: 5.8,
    },
  };

  const currentStats =
    stats[
      activePeriod === 'all'
        ? 'total'
        : activePeriod === 'monthly'
          ? 'monthly'
          : 'weekly'
    ];

  const recentMatches = [
    {
      id: 1,
      opponent: 'Ali_G',
      result: 'win',
      score: '5-2',
      date: '2026-05-01',
      points: 50,
      tournament: 'بطولة القاهرة',
    },
    {
      id: 2,
      opponent: 'Omar_X',
      result: 'win',
      score: '4-3',
      date: '2026-04-28',
      points: 45,
      tournament: 'الدوري الأسبوعي',
    },
    {
      id: 3,
      opponent: 'Sara_Bball',
      result: 'loss',
      score: '2-5',
      date: '2026-04-25',
      points: 0,
      tournament: 'كأس التحدي',
    },
  ];

  const achievements = [
    {
      id: 1,
      name: 'الفائز ببطولة القاهرة',
      icon: '🏆',
      date: '2026-03-15',
      points: 500,
      rare: true,
    },
    {
      id: 2,
      name: '100 فوز',
      icon: '🎯',
      date: '2026-02-10',
      points: 200,
      rare: false,
    },
    {
      id: 3,
      name: 'خمسة انتصارات متتالية',
      icon: '🔥',
      date: '2026-01-20',
      points: 150,
      rare: false,
    },
    {
      id: 4,
      name: 'ماستر 8-Ball',
      icon: '🎱',
      date: '2025-12-01',
      points: 250,
      rare: true,
    },
  ];

  const opponentsStats = [
    { name: 'Ali_G', matches: 8, wins: 6, losses: 2, winRate: 75 },
    { name: 'Omar_X', matches: 6, wins: 4, losses: 2, winRate: 66.7 },
    { name: 'Sara_Bball', matches: 5, wins: 3, losses: 2, winRate: 60 },
  ];

  const monthlyPerformance = [
    { month: 'يناير', wins: 18, losses: 5, points: 850 },
    { month: 'فبراير', wins: 22, losses: 4, points: 1050 },
    { month: 'مارس', wins: 20, losses: 6, points: 980 },
    { month: 'أبريل', wins: 24, losses: 3, points: 1200 },
  ];

  const handleLogout = async () => {
    const { auth } = await import('../../lib/firebase');
    await auth.signOut();
    sessionStorage.clear();
    navigate('/login');
  };

  const menuItems = [
    { id: 'dashboard', name: 'الرئيسية', icon: '🏠', path: '/dashboard' },
    { id: 'tournaments', name: 'البطولات', icon: '🏆', path: '/tournaments' },
    { id: 'statistics', name: 'الإحصائيات', icon: '📊', path: '/statistics' },
    {
      id: 'leaderboard',
      name: 'ترتيب المتصدرين',
      icon: '🥇',
      path: '/leaderboard',
    },
    { id: 'profile', name: 'الملف الشخصي', icon: '👤', path: '/profile' },
    { id: 'settings', name: 'الإعدادات', icon: '⚙️', path: '/settings' },
    { id: 'support', name: 'دعم المطورين', icon: '💝', path: '/support' },
  ];

  if (loading) {
    return (
      <div className="stats-loading">
        <div className="loading-spinner"></div>
        <p>جاري تحميل الإحصائيات...</p>
      </div>
    );
  }

  return (
    <div
      className="stats-root"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="stats-overlay">
        {/* الهيدر العلوي */}
        <header className="stats-header">
          <div
            className="navbar-brand"
            onClick={() =>
              navigate(
                userRole === 'owner'
                  ? '/owner-dashboard'
                  : userRole === 'admin'
                    ? '/admin-dashboard'
                    : '/dashboard',
              )
            }
          >
            <span className="brand-icon">🎱</span>
            <span className="brand-text">كيموارينا</span>
          </div>
          <div className="navbar-center">
            <span className="navbar-title">الإحصائيات المتقدمة</span>
          </div>
          <div className="navbar-right">
            <div className="avatar-circle" onClick={() => navigate('/profile')}>
              <img src={getCurrentUserAvatar()} alt="Avatar" />
            </div>
          </div>
        </header>

        {/* زر فتح القائمة للجوال */}
        <button
          className="mobile-menu-btn"
          onClick={() => setSidebarOpen(true)}
        >
          ☰
        </button>

        {/* القائمة الجانبية */}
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

        {/* المحتوى الرئيسي */}
        <main className="stats-main">
          <div className="stats-header-section">
            <h1>📊 الإحصائيات المتقدمة</h1>
            <p>
              مرحباً {userData?.name || userGamertag}، إليك إحصائياتك وأدائك
            </p>
          </div>

          {/* أزرار الفترة الزمنية */}
          <div className="period-buttons">
            <button
              className={`period-btn ${activePeriod === 'all' ? 'active' : ''}`}
              onClick={() => setActivePeriod('all')}
            >
              📅 الكل
            </button>
            <button
              className={`period-btn ${activePeriod === 'monthly' ? 'active' : ''}`}
              onClick={() => setActivePeriod('monthly')}
            >
              📆 شهري
            </button>
            <button
              className={`period-btn ${activePeriod === 'weekly' ? 'active' : ''}`}
              onClick={() => setActivePeriod('weekly')}
            >
              📊 أسبوعي
            </button>
          </div>

          {/* بطاقات الإحصائيات الرئيسية */}
          <div className="main-stats-grid">
            <div className="stat-card">
              <div className="stat-icon">🎯</div>
              <div className="stat-value">{currentStats.matches}</div>
              <div className="stat-label">إجمالي المباريات</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🏆</div>
              <div className="stat-value">{currentStats.wins}</div>
              <div className="stat-label">فوز</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">💔</div>
              <div className="stat-value">{currentStats.losses}</div>
              <div className="stat-label">خسارة</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">⭐</div>
              <div className="stat-value">{currentStats.winRate}%</div>
              <div className="stat-label">نسبة الفوز</div>
            </div>
          </div>

          {/* إحصائيات متقدمة */}
          <div className="advanced-stats">
            <div className="stat-card-large">
              <h3>نسبة الفوز</h3>
              <div className="winrate-circle">
                <svg viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="#f5c518"
                    strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 52 * (currentStats.winRate / 100)} ${2 * Math.PI * 52 * ((100 - currentStats.winRate) / 100)}`}
                    strokeLinecap="round"
                    transform="rotate(-90 60 60)"
                  />
                  <text
                    x="60"
                    y="68"
                    textAnchor="middle"
                    fill="#f5c518"
                    fontSize="22"
                    fontWeight="bold"
                  >
                    {currentStats.winRate}%
                  </text>
                  <text
                    x="60"
                    y="82"
                    textAnchor="middle"
                    fill="rgba(255,255,255,0.5)"
                    fontSize="10"
                  >
                    نسبة الفوز
                  </text>
                </svg>
              </div>
            </div>
            <div className="stat-card-large">
              <h3>النقاط الإجمالية</h3>
              <div className="points-display">
                <span className="points-value">
                  {currentStats.points.toLocaleString()}
                </span>
                <span className="points-label">نقطة</span>
              </div>
              <div className="points-progress">
                <div
                  className="points-bar"
                  style={{ width: `${(currentStats.points / 10000) * 100}%` }}
                ></div>
              </div>
              <p className="points-next">الهدف: 10,000 نقطة</p>
            </div>
            <div className="stat-card-large">
              <h3>الترتيب العالمي</h3>
              <div className="rank-badge-large">
                <span className="rank-icon">🌍</span>
                <span className="rank-number">#{userData?.ranking || 100}</span>
              </div>
              <div className="rank-progress">
                <div
                  className="rank-bar"
                  style={{
                    width: `${((100 - (userData?.ranking || 100)) / 100) * 100}%`,
                  }}
                ></div>
              </div>
              <p className="rank-text">
                من {userData?.total_users || 1250} لاعب
              </p>
            </div>
          </div>

          {/* إحصائيات إضافية */}
          <div className="extra-stats">
            <div className="extra-stat-card">
              <span className="extra-icon">🔥</span>
              <div>
                <span className="extra-value">{stats.total.longestStreak}</span>
                <span className="extra-label">أطول سلسلة انتصارات</span>
              </div>
            </div>
            <div className="extra-stat-card">
              <span className="extra-icon">⭐</span>
              <div>
                <span className="extra-value">{stats.total.achievements}</span>
                <span className="extra-label">الإنجازات</span>
              </div>
            </div>
            <div className="extra-stat-card">
              <span className="extra-icon">🎯</span>
              <div>
                <span className="extra-value">{stats.total.avgScore}</span>
                <span className="extra-label">متوسط النقاط لكل مباراة</span>
              </div>
            </div>
            <div className="extra-stat-card">
              <span className="extra-icon">⏱️</span>
              <div>
                <span className="extra-value">{stats.total.totalTime}</span>
                <span className="extra-label">إجمالي وقت اللعب</span>
              </div>
            </div>
          </div>

          {/* الأداء ضد الخصوم */}
          <div className="opponents-section">
            <h2>🎯 الأداء ضد الخصوم</h2>
            <div className="opponents-grid">
              {opponentsStats.map((opponent, index) => (
                <div key={index} className="opponent-card">
                  <div className="opponent-header">
                    <span className="opponent-name">{opponent.name}</span>
                    <span
                      className={`opponent-winrate ${opponent.winRate >= 70 ? 'high' : opponent.winRate >= 50 ? 'medium' : 'low'}`}
                    >
                      {opponent.winRate}%
                    </span>
                  </div>
                  <div className="opponent-stats">
                    <span>🎯 {opponent.matches} مباراة</span>
                    <span>🏆 {opponent.wins} فوز</span>
                    <span>💔 {opponent.losses} خسارة</span>
                  </div>
                  <div className="opponent-progress">
                    <div
                      className="opponent-bar"
                      style={{ width: `${opponent.winRate}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* الإنجازات */}
          <div className="achievements-section">
            <h2>🏆 الإنجازات</h2>
            <div className="achievements-grid">
              {achievements.map((achievement) => (
                <div
                  key={achievement.id}
                  className={`achievement-card ${achievement.rare ? 'rare' : ''}`}
                >
                  <div className="achievement-icon">{achievement.icon}</div>
                  <div className="achievement-info">
                    <h4>{achievement.name}</h4>
                    <p>{achievement.date}</p>
                    <span className="achievement-points">
                      +{achievement.points} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* آخر المباريات */}
          <div className="recent-matches-section">
            <h2>🎱 آخر المباريات</h2>
            <div className="matches-table-wrapper">
              <table className="matches-table">
                <thead>
                  <tr>
                    <th>الخصم</th>
                    <th>البطولة</th>
                    <th>النتيجة</th>
                    <th>التاريخ</th>
                    <th>النقاط</th>
                  </tr>
                </thead>
                <tbody>
                  {recentMatches.map((match) => (
                    <tr
                      key={match.id}
                      className={
                        match.result === 'win' ? 'win-row' : 'loss-row'
                      }
                    >
                      <td>
                        <div className="opponent-cell">
                          <span className="opponent-avatar">
                            {match.result === 'win' ? '🏆' : '💔'}
                          </span>
                          {match.opponent}
                        </div>
                      </td>
                      <td>{match.tournament}</td>
                      <td>
                        <span
                          className={`result-badge ${match.result === 'win' ? 'win' : 'loss'}`}
                        >
                          {match.result === 'win' ? 'فوز' : 'خسارة'} (
                          {match.score})
                        </span>
                      </td>
                      <td>{match.date}</td>
                      <td
                        className={
                          match.result === 'win' ? 'points-win' : 'points-loss'
                        }
                      >
                        {match.points > 0 ? `+${match.points}` : match.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* الأداء الشهري */}
          <div className="monthly-performance-section">
            <h2>📈 الأداء الشهري</h2>
            <div className="chart-container">
              <div className="chart-bars">
                {monthlyPerformance.map((month, index) => (
                  <div key={index} className="chart-bar-item">
                    <div className="chart-bar-wrapper">
                      <div
                        className="chart-bar"
                        style={{ height: `${(month.wins / 30) * 100}%` }}
                      ></div>
                    </div>
                    <span className="chart-label">{month.month}</span>
                    <span className="chart-value">{month.wins} فوز</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* زر الرجوع للأعلى */}
        {showBackToTop && (
          <button
            className="back-to-top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            ↑
          </button>
        )}
      </div>
    </div>
  );
};

export default Statistics;
