// src/pages/Leaderboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import '../../styles/Leaderboard.css';

const Leaderboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState([]);
  const [userRank, setUserRank] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState('leaderboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLevel, setFilterLevel] = useState('all');
  const [showBackToTop, setShowBackToTop] = useState(false);

  const userId = sessionStorage.getItem('userId');
  const userGamertag = sessionStorage.getItem('userGamertag');
  const userRole = sessionStorage.getItem('userRole');

  // مراقبة التمرير
  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // جلب بيانات الترتيب
  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('users')
          .select(
            'uid, name, gamertag, avatar, level, total_points, wins, losses, country',
          )
          .order('total_points', { ascending: false })
          .limit(100);

        if (error) throw error;

        const rankedData = data.map((user, index) => ({
          ...user,
          rank: index + 1,
          winRate:
            user.wins && user.losses
              ? Math.round((user.wins / (user.wins + user.losses)) * 100)
              : 0,
        }));

        setLeaderboard(rankedData);

        const userRankData = rankedData.find((u) => u.uid === userId);
        if (userRankData) setUserRank(userRankData);
      } catch (error) {
        console.error('Error fetching leaderboard:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, [userId]);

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

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [sidebarOpen]);

  const getCurrentUserAvatar = () => {
    const user = leaderboard.find((u) => u.uid === userId);
    if (user?.avatar) return user.avatar;
    const encodedName = encodeURIComponent(
      (user?.name || userGamertag || 'U').substring(0, 2),
    );
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&bold=true&name=${encodedName}`;
  };

  const getLevelColor = (level) => {
    switch (level?.toLowerCase()) {
      case 'pro':
        return '#f5c518';
      case 'advanced':
        return '#8B5CF6';
      case 'intermediate':
        return '#10b981';
      default:
        return '#8a8faa';
    }
  };

  const filteredPlayers = () => {
    let filtered = [...leaderboard];
    if (searchTerm) {
      filtered = filtered.filter(
        (p) =>
          p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.gamertag?.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }
    if (filterLevel !== 'all') {
      filtered = filtered.filter(
        (p) => p.level?.toLowerCase() === filterLevel.toLowerCase(),
      );
    }
    return filtered;
  };

  const displayPlayers = filteredPlayers();
  const topThree = displayPlayers.filter((p) => p.rank <= 3);
  const restPlayers = displayPlayers.filter((p) => p.rank > 3);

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
      <div className="leaderboard-loading">
        <div className="loading-spinner"></div>
        <p>جاري تحميل الترتيب...</p>
      </div>
    );
  }

  return (
    <div
      className="leaderboard-root"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="leaderboard-overlay">
        <Navbar toggleSidebar={() => setSidebarOpen(true)} />

        {/* القائمة الجانبية */}
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          userData={{
            name:
              leaderboard.find((u) => u.uid === userId)?.name ||
              userGamertag ||
              'اللاعب',
            level: leaderboard.find((u) => u.uid === userId)?.level || 'متوسط',
            avatar: getCurrentUserAvatar(),
          }}
          userRole={userRole}
          activeMenu={activeMenu}
          onMenuClick={setActiveMenu}
          onLogout={handleLogout}
          menuItems={menuItems}
        />

        {/* المحتوى الرئيسي */}
        <main className="leaderboard-main">
          <div className="leaderboard-header-section">
            <h1>🏆 ترتيب المتصدرين</h1>
            <p>أفضل اللاعبين في منصة كيموارينا</p>
          </div>

          {/* بطاقة ترتيبي */}
          {userRank && (
            <div className="my-rank-card">
              <div className="my-rank-info">
                <span className="my-rank-label">ترتيبي الحالي</span>
                <div className="my-rank-value">
                  <span className="my-rank-number">#{userRank.rank}</span>
                  <span className="my-rank-points">
                    {userRank.total_points?.toLocaleString()} نقطة
                  </span>
                </div>
              </div>
              <div className="my-rank-progress">
                <div className="rank-progress-bar">
                  <div
                    className="rank-progress-fill"
                    style={{
                      width: `${(userRank.rank / leaderboard.length) * 100}%`,
                    }}
                  ></div>
                </div>
                <p className="next-rank-text">
                  على بعد{' '}
                  {Math.abs(
                    (leaderboard[userRank.rank - 2]?.total_points || 0) -
                      userRank.total_points,
                  )}{' '}
                  نقطة من المركز {userRank.rank - 1}
                </p>
              </div>
            </div>
          )}

          {/* منصة التتويج لأفضل 3 لاعبين */}
          <div className="top-three-section">
            <div className="top-three-container">
              {topThree[1] && (
                <div className="top-card second-place">
                  <div className="top-rank-badge">#2</div>
                  <div className="top-avatar">
                    {topThree[1].avatar ? (
                      <img src={topThree[1].avatar} alt={topThree[1].name} />
                    ) : (
                      <span>🥈</span>
                    )}
                  </div>
                  <h3 className="top-name">
                    {topThree[1].name || topThree[1].gamertag}
                  </h3>
                  <p className="top-level">{topThree[1].level}</p>
                  <div className="top-points">
                    {topThree[1].total_points?.toLocaleString()} pts
                  </div>
                  <div className="top-country">
                    {topThree[1].country || '🌍'}
                  </div>
                </div>
              )}
              {topThree[0] && (
                <div className="top-card first-place">
                  <div className="crown-icon">👑</div>
                  <div className="top-rank-badge">#1</div>
                  <div className="top-avatar gold-avatar">
                    {topThree[0].avatar ? (
                      <img src={topThree[0].avatar} alt={topThree[0].name} />
                    ) : (
                      <span>🥇</span>
                    )}
                  </div>
                  <h3 className="top-name">
                    {topThree[0].name || topThree[0].gamertag}
                  </h3>
                  <p className="top-level">{topThree[0].level}</p>
                  <div className="top-points gold-text">
                    {topThree[0].total_points?.toLocaleString()} pts
                  </div>
                  <div className="top-country">
                    {topThree[0].country || '🌍'}
                  </div>
                </div>
              )}
              {topThree[2] && (
                <div className="top-card third-place">
                  <div className="top-rank-badge">#3</div>
                  <div className="top-avatar">
                    {topThree[2].avatar ? (
                      <img src={topThree[2].avatar} alt={topThree[2].name} />
                    ) : (
                      <span>🥉</span>
                    )}
                  </div>
                  <h3 className="top-name">
                    {topThree[2].name || topThree[2].gamertag}
                  </h3>
                  <p className="top-level">{topThree[2].level}</p>
                  <div className="top-points">
                    {topThree[2].total_points?.toLocaleString()} pts
                  </div>
                  <div className="top-country">
                    {topThree[2].country || '🌍'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* شريط البحث والفلتر */}
          <div className="search-filter-bar">
            <div className="search-box">
              <input
                type="text"
                placeholder="🔍 بحث عن لاعب..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              className="filter-select"
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
            >
              <option value="all">كل المستويات</option>
              <option value="pro">محترف</option>
              <option value="advanced">متقدم</option>
              <option value="intermediate">متوسط</option>
              <option value="beginner">مبتدئ</option>
            </select>
          </div>

          {/* جدول الترتيب */}
          <div className="leaderboard-table-wrapper">
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>الترتيب</th>
                  <th>اللاعب</th>
                  <th>المستوى</th>
                  <th>النقاط</th>
                  <th>فوز</th>
                  <th>خسارة</th>
                  <th>المعدل</th>
                </tr>
              </thead>
              <tbody>
                {restPlayers.map((player) => (
                  <tr
                    key={player.uid}
                    className={player.uid === userId ? 'current-user' : ''}
                    onClick={() => navigate(`/player/${player.uid}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td className="rank-col">
                      <span className={`rank-badge rank-${player.rank}`}>
                        #{player.rank}
                      </span>
                    </td>
                    <td className="player-col">
                      <div className="player-info">
                        <span className="player-avatar">
                          {player.avatar ? (
                            <img src={player.avatar} alt={player.name} />
                          ) : (
                            <span>🎱</span>
                          )}
                        </span>
                        <div className="player-details">
                          <span className="player-name">
                            {player.name || player.gamertag}
                          </span>
                          <span className="player-country">
                            {player.country || '🌍'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="level-col">
                      <span
                        className={`level-tag level-${player.level?.toLowerCase() || 'intermediate'}`}
                      >
                        {player.level || 'Intermediate'}
                      </span>
                    </td>
                    <td className="points-col">
                      {player.total_points?.toLocaleString()}
                    </td>
                    <td className="wins-col">{player.wins || 0}</td>
                    <td className="losses-col">{player.losses || 0}</td>
                    <td className="rate-col">
                      <span className="win-rate">{player.winRate}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {displayPlayers.length === 0 && (
            <div className="empty-state">
              <span className="empty-icon">🏆</span>
              <h3>لا توجد نتائج</h3>
              <p>لا يوجد لاعبون مطابقون لبحثك</p>
            </div>
          )}

          {/* تذييل الجوائز */}
          <div className="rewards-footer">
            <div className="reward-item">
              <span className="reward-icon">👑</span>
              <div className="reward-info">
                <h4>المركز الأول</h4>
                <p>50,000 نقطة + كأس البطولة</p>
              </div>
            </div>
            <div className="reward-item">
              <span className="reward-icon">🥈</span>
              <div className="reward-info">
                <h4>المركز الثاني</h4>
                <p>30,000 نقطة + ميدالية فضية</p>
              </div>
            </div>
            <div className="reward-item">
              <span className="reward-icon">🥉</span>
              <div className="reward-info">
                <h4>المركز الثالث</h4>
                <p>20,000 نقطة + ميدالية برونزية</p>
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

export default Leaderboard;
