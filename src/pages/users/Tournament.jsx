// src/pages/users/Tournament.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  supabase,
  getAllTournaments,
  addParticipant,
  removeParticipant,
  requestJoinTournament,
  getChatMessages,
  subscribeToChat,
  sendChatMessage,
  uploadChatImage,
} from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import Sidebar from '../../components/Sidebar';
import '../../styles/Tournaments.css';
import '../../styles/app.css';

// دالة مساعدة للحصول على صورة افتراضية
const getAvatarUrl = (avatar, name) => {
  if (avatar && avatar !== 'null' && avatar !== 'undefined') return avatar;
  return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&bold=true&name=${encodeURIComponent((name || 'U').substring(0, 2))}`;
};

const Tournaments = () => {
  const navigate = useNavigate();
  const [allTournaments, setAllTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [detailsCard, setDetailsCard] = useState(null); // معرف البطاقة المقلوبة للتفاصيل
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState('tournaments');
  const [flippedCard, setFlippedCard] = useState(null); // معرف البطاقة المقلوبة
  const [rulesCard, setRulesCard] = useState(null); // معرف البطاقة المقلوبة للقوانين
  const [ratingModal, setRatingModal] = useState(null);
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingHover, setRatingHover] = useState(0);
  const [toast, setToast] = useState(null);
  const [currentUserData, setCurrentUserData] = useState(null);
  const [headerVisible, setHeaderVisible] = useState(true);
  const headerLastScroll = React.useRef(0);

  // تأثير إخفاء/إظهار الهيدر عند التمرير
  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      if (currentY > headerLastScroll.current && currentY > 60) {
        setHeaderVisible(false);
      } else if (currentY < headerLastScroll.current) {
        setHeaderVisible(true);
      }
      headerLastScroll.current = currentY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const userId = auth.currentUser?.uid || sessionStorage.getItem('userId');
  const userGamertag = sessionStorage.getItem('userGamertag');
  const userRole = sessionStorage.getItem('userRole');

  // Toast auto-dismiss
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 2500);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const showToast = (msg) => setToast(msg);

  const menuItems = [
    { id: 'dashboard', name: 'الرئيسية', icon: '🏠', path: '/dashboard' },
    { id: 'tournaments', name: 'البطولات', icon: '🏆', path: '/tournaments' },
    { id: 'statistics', name: 'الإحصائيات', icon: '📊', path: '/statistics' },
    { id: 'leaderboard', name: 'المتصدرين', icon: '🥇', path: '/leaderboard' },
    { id: 'profile', name: 'الملف الشخصي', icon: '👤', path: '/profile' },
    { id: 'settings', name: 'الإعدادات', icon: '⚙️', path: '/settings' },
    { id: 'support', name: 'دعم المطورين', icon: '💝', path: '/support' },
  ];

  // جلب بيانات المستخدم الحالي من Supabase
  useEffect(() => {
    if (!userId) return;
    const fetchUser = async () => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('uid, name, gamertag, avatar, level, total_points')
          .eq('uid', userId)
          .single();
        if (!error && data) setCurrentUserData(data);
      } catch (err) {
        console.error('Error fetching user:', err);
      }
    };
    fetchUser();
  }, [userId]);

  // جلب البطولات من Supabase
  const fetchTournaments = async () => {
    setLoading(true);
    try {
      const data = await getAllTournaments();
      setAllTournaments(data || []);
    } catch (err) {
      console.error('Error fetching tournaments:', err);
      setAllTournaments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTournaments();
  }, []);

  // حساب الإحصائيات
  const stats = {
    all: allTournaments.length,
    active: allTournaments.filter((t) => t.status === 'active').length,
    upcoming: allTournaments.filter(
      (t) => t.status === 'upcoming' || t.status === 'pending',
    ).length,
    completed: allTournaments.filter((t) => t.status === 'completed').length,
    joined: allTournaments.filter((t) =>
      (t.participants || []).includes(userId),
    ).length,
  };

  // التصفية والبحث
  const filtered = allTournaments.filter((t) => {
    const matchFilter =
      filterType === 'all' ||
      (filterType === 'active' && t.status === 'active') ||
      (filterType === 'upcoming' &&
        (t.status === 'upcoming' || t.status === 'pending')) ||
      (filterType === 'completed' && t.status === 'completed') ||
      (filterType === 'joined' && (t.participants || []).includes(userId));
    const matchSearch =
      !searchTerm ||
      t.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.location?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchFilter && matchSearch;
  });

  const isParticipant = (t) => (t.participants || []).includes(userId) || false;
  const isApproved = (t) =>
    (t.approved_players || []).includes(userId) || false;
  const isWaiting = (t) => (t.waiting_list || []).includes(userId) || false;

  const statusInfo = (status) => {
    switch (status) {
      case 'active':
        return { label: 'مفتوحة', cls: 'active' };
      case 'upcoming':
      case 'pending':
        return { label: 'قادمة', cls: 'upcoming' };
      case 'completed':
        return { label: 'منتهية', cls: 'completed' };
      default:
        return { label: 'مفتوحة', cls: 'active' };
    }
  };

  // الانضمام لبطولة - يستخدم Supabase
  const handleJoin = async (t, e) => {
    e.stopPropagation();
    if (!userId) {
      showToast('❌ يرجى تسجيل الدخول أولاً');
      return;
    }
    if (isParticipant(t)) {
      showToast('⚠️ أنت مسجل بالفعل');
      return;
    }
    if ((t.current_players || 0) >= (t.max_players || 32)) {
      showToast('❌ البطولة ممتلئة');
      return;
    }

    const tournamentId = t.tournament_id || t.id;
    // نظام الانضمام بموافقة الإدارة
    const result = await requestJoinTournament(tournamentId, userId);

    if (result.success) {
      setAllTournaments((prev) =>
        prev.map((x) =>
          (x.tournament_id || x.id) === tournamentId
            ? { ...x, waiting_list: [...(x.waiting_list || []), userId] }
            : x,
        ),
      );
      showToast(`⏳ ${result.message}`);
    } else {
      showToast(`❌ ${result.message}`);
    }
  };

  // الانسحاب - يقلب البطاقة ثم يؤكد
  const handleWithdraw = async (t, e) => {
    e.stopPropagation();
    const tournamentId = t.tournament_id || t.id;

    // إعادة البطاقة لوضعها الطبيعي
    setFlippedCard(null);

    // تحديث محلي فوري
    setAllTournaments((prev) =>
      prev.map((x) =>
        (x.tournament_id || x.id) === tournamentId
          ? {
              ...x,
              participants: (x.participants || []).filter((p) => p !== userId),
              current_players: Math.max(0, (x.current_players || 1) - 1),
            }
          : x,
      ),
    );

    // تطبيق في الخلفية
    const result = await removeParticipant(tournamentId, userId);
    showToast(result.success ? `✅ ${result.message}` : `❌ ${result.message}`);
  };

  // التقييم - يستخدم Supabase
  const handleRating = async (t, rating, e) => {
    e.stopPropagation();
    if (rating === 0) return;
    const ratedBy = t.rated_by || [];
    const prevRating = t.rating || 0;
    const newRating = ratedBy.length
      ? Math.round(
          (prevRating * ratedBy.length + rating) / (ratedBy.length + 1),
        )
      : rating;
    const newRatedBy = [...ratedBy, userId];

    try {
      const tournamentId = t.tournament_id || t.id;
      const { error } = await supabase
        .from('tournaments')
        .update({ rating: newRating, rated_by: newRatedBy })
        .eq('tournament_id', tournamentId);

      if (error) throw error;

      setAllTournaments((prev) =>
        prev.map((x) =>
          (x.tournament_id || x.id) === tournamentId
            ? { ...x, rating: newRating, rated_by: newRatedBy }
            : x,
        ),
      );
      setRatingModal(null);
      setRatingValue(0);
      showToast(`⭐ تم التقييم ${rating}/5`);
    } catch (err) {
      console.error(err);
      showToast('❌ فشل التقييم');
    }
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
      sessionStorage.clear();
      navigate('/login');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="tournament-loading">
        <div className="loading-spinner" />
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>
          جاري تحميل البطولات...
        </p>
      </div>
    );
  }

  return (
    <div
      className="tournaments-page"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="tournaments-page-overlay">
        {/* الهيدر */}
        <header
          className={`tournament-header ${!headerVisible ? 'header-hidden' : ''}`}
        >
          <div className="tournament-header-left">
            <button
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen(true)}
            >
              ☰
            </button>
            <span className="tournament-header-title">🏆 البطولات</span>
          </div>
          <div
            className="tournament-header-avatar"
            onClick={() => navigate('/profile')}
          >
            <img
              src={getAvatarUrl(currentUserData?.avatar, currentUserData?.name)}
              alt=""
            />
          </div>
        </header>

        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          userData={currentUserData}
          userRole={userRole}
          activeMenu={activeMenu}
          onMenuClick={setActiveMenu}
          onLogout={handleLogout}
          menuItems={menuItems}
        />

        <main className="tournament-main">
          {/* الهيرو */}
          <div className="tournament-hero">
            <div className="tournament-hero-icon">🏆</div>
            <h1>اكتشف البطولات</h1>
            <p>شارك وتنافس مع أفضل اللاعبين العرب</p>
          </div>

          {/* شريط الإحصائيات */}
          <div className="tournament-stats-bar">
            {[
              { key: 'all', label: 'الكل', num: stats.all },
              { key: 'active', label: '🟢 مفتوحة', num: stats.active },
              { key: 'upcoming', label: '⏰ قادمة', num: stats.upcoming },
              { key: 'completed', label: '✅ منتهية', num: stats.completed },
              { key: 'joined', label: '👥 بطولاتي', num: stats.joined },
            ].map((item) => (
              <button
                key={item.key}
                className={`tournament-stat-pill ${filterType === item.key ? 'active' : ''}`}
                onClick={() => setFilterType(item.key)}
              >
                {item.label}
                <span className="num">{item.num}</span>
              </button>
            ))}
          </div>

          {/* البحث */}
          <div className="tournament-search">
            <input
              type="text"
              placeholder="🔍 ابحث عن بطولة..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* قائمة البطولات */}
          <div className="tournament-list">
            {filtered.map((t) => {
              const status = statusInfo(t.status);
              const slotsLeft =
                (t.max_players || 32) - (t.current_players || 0);
              const isFull = slotsLeft <= 0;
              const progress = Math.min(
                100,
                ((t.current_players || 0) / (t.max_players || 32)) * 100,
              );
              const joined = isParticipant(t);
              const hasAnyRules = !!(
                t.rules ||
                t.rule_round_32 ||
                t.rule_round_16 ||
                t.rule_round_8 ||
                t.rule_quarter ||
                t.rule_semi ||
                t.rule_final
              );

              const tid = t.tournament_id || t.id;
              const isWithdrawFlipped = flippedCard === tid;
              const isDetailsFlipped = detailsCard === tid;
              const isRulesFlipped = rulesCard === tid;
              const isFlipped =
                isWithdrawFlipped || isDetailsFlipped || isRulesFlipped;
              // نحدد أي وجه خلفي يظهر (وليس كلاهما)
              const activeBack = isDetailsFlipped
                ? 'details'
                : isWithdrawFlipped
                  ? 'withdraw'
                  : isRulesFlipped
                    ? 'rules'
                    : null;

              return (
                <div
                  key={tid}
                  className={`tournament-item ${isFlipped ? 'flipped' : ''}`}
                  onClick={() => {
                    if (isFlipped) {
                      setDetailsCard(null);
                      setFlippedCard(null);
                      setRulesCard(null);
                    }
                  }}
                >
                  <div className="tournament-item-inner">
                    {/* الوجه الأمامي - البطاقة */}
                    <div className="tournament-item-front">
                      <div className="tournament-item-cover">
                        {t.image ? (
                          <img src={t.image} alt={t.title} />
                        ) : (
                          <span className="tournament-item-cover-icon">🏆</span>
                        )}
                        <span
                          className={`tournament-cover-badge ${status.cls}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      <div className="tournament-item-body">
                        <div className="tournament-item-title">{t.title}</div>
                        {t.description && (
                          <div className="tournament-item-desc">
                            {t.description}
                          </div>
                        )}

                        <div className="tournament-item-details">
                          <span className="tournament-detail-chip">
                            📅 {t.start_date || t.startDate}
                          </span>
                          <span className="tournament-detail-chip">
                            📍 {t.location || 'عبر الإنترنت'}
                          </span>
                          <span className="tournament-detail-chip">
                            🎱 {t.type || '8 Ball'}
                          </span>
                        </div>

                        <div className="tournament-progress">
                          <div className="tournament-progress-bar">
                            <div
                              className="tournament-progress-fill"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <div className="tournament-progress-text">
                            <span>{t.current_players || 0}</span>/
                            {t.max_players || 32}
                          </div>
                        </div>

                        <div className="tournament-prize">
                          <span className="tournament-prize-icon">💰</span>
                          <span className="tournament-prize-value">
                            {t.prize || 'بدون جائزة'}
                          </span>
                        </div>

                        <div className="tournament-rating">
                          <div className="tournament-stars">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <span
                                key={s}
                                className={`tournament-star ${(t.rating || 0) >= s ? 'filled' : ''} ${t.status === 'completed' && !t.rated_by?.includes(userId) ? 'interactive' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (
                                    t.status === 'completed' &&
                                    !t.rated_by?.includes(userId)
                                  ) {
                                    setRatingModal(t);
                                    setRatingValue(0);
                                  }
                                }}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                          <span className="tournament-rating-text">
                            {t.rating > 0
                              ? `${t.rating}/5`
                              : t.status === 'completed' &&
                                  !t.rated_by?.includes(userId)
                                ? 'قيّم البطولة'
                                : 'لم يقيم بعد'}
                          </span>
                        </div>

                        {/* الأزرار - تفاصيل + القوانين + انضمام/انسحاب */}
                        <div className="tournament-item-actions">
                          <button
                            className="tournament-btn details"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFlippedCard(null);
                              setRulesCard(null);
                              setDetailsCard(tid);
                            }}
                          >
                            تفاصيل
                          </button>
                          {hasAnyRules && (
                            <button
                              className="tournament-btn rules-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailsCard(null);
                                setFlippedCard(null);
                                setRulesCard(tid);
                              }}
                            >
                              📜 القوانين
                            </button>
                          )}
                          {/* زر الدردشة - يظهر للموافق عليهم */}
                          {isApproved(t) && (
                            <button
                              className="tournament-btn chat-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailsCard(null);
                                setFlippedCard(null);
                                setRulesCard(null);
                                // فتح نافذة الدردشة - سنستخدم navigate لاحقاً
                                navigate(`/tournament-chat/${tid}`);
                              }}
                            >
                              💬 الدردشة
                            </button>
                          )}

                          {(t.status === 'active' ||
                            t.status === 'upcoming' ||
                            t.status === 'pending') &&
                            !isFull &&
                            !isApproved(t) && (
                              <button
                                className={`tournament-btn ${isWaiting(t) ? 'waiting' : joined ? 'withdraw' : 'join'}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (joined) {
                                    setDetailsCard(null);
                                    setFlippedCard(tid);
                                  } else if (!isWaiting(t)) handleJoin(t, e);
                                  else showToast('⏳ طلبك قيد المراجعة');
                                }}
                              >
                                {isWaiting(t)
                                  ? '⏳ قيد المراجعة'
                                  : joined
                                    ? 'انسحاب'
                                    : 'انضم الآن'}
                              </button>
                            )}
                          {(t.status === 'active' ||
                            t.status === 'upcoming' ||
                            t.status === 'pending') &&
                            isFull &&
                            !joined &&
                            !isApproved(t) && (
                              <button className="tournament-btn full" disabled>
                                ممتلئة
                              </button>
                            )}
                        </div>
                      </div>
                    </div>

                    {/* الوجه الخلفي - التفاصيل (تصميم احترافي) */}
                    <div
                      className={`tournament-item-back details-back ${activeBack === 'details' ? 'visible' : ''}`}
                    >
                      <div className="tournament-back-scroll">
                        {/* زر عائم للتمرير لأسفل */}
                        <button
                          className="td-scroll-down-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            const scrollEl = e.currentTarget.closest(
                              '.tournament-item-back',
                            );
                            if (scrollEl) {
                              scrollEl.scrollTo({
                                top: scrollEl.scrollHeight,
                                behavior: 'smooth',
                              });
                            }
                          }}
                          title="التمرير لأسفل"
                        >
                          ⬇
                        </button>

                        {/* الهيدر */}
                        <div className="td-header">
                          <div className="td-header-glow" />
                          <div className="td-header-content">
                            <span className="td-header-icon">🏆</span>
                            <h3 className="td-header-title">{t.title}</h3>
                            <span className={`td-badge ${status.cls}`}>
                              {status.label}
                            </span>
                          </div>
                        </div>

                        {/* المعلومات الأساسية */}
                        <div className="td-section">
                          <div className="td-section-title">
                            📋 معلومات البطولة
                          </div>
                          <div className="td-grid td-grid-2">
                            <div className="td-item">
                              <span className="td-label">
                                📅 نهاية التسجيلات
                              </span>
                              <span className="td-value">
                                {t.start_date || t.startDate || 'غير محدد'}
                              </span>
                            </div>
                            <div className="td-item">
                              <span className="td-label">📅 بداية البطولة</span>
                              <span className="td-value">
                                {t.end_date || t.endDate || 'غير محدد'}
                              </span>
                            </div>
                            <div className="td-item">
                              <span className="td-label">📍 المكان</span>
                              <span className="td-value">
                                {t.location || 'عبر الإنترنت'}
                              </span>
                            </div>
                            <div className="td-item">
                              <span className="td-label">🎱 النوع</span>
                              <span className="td-value">
                                {t.type || '8 Ball Pool'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* الجائزة والمشاركين */}
                        <div className="td-divider" />
                        <div className="td-section">
                          <div className="td-section-title">
                            💰 الجائزة والمشاركون
                          </div>
                          <div className="td-grid td-grid-2">
                            <div className="td-item td-item-accent td-item-prize">
                              <span className="td-label">💰 قيمة الجائزة</span>
                              <span className="td-value td-value-gold">
                                {t.prize || 'بدون جائزة'}
                              </span>
                            </div>
                            <div className="td-item td-item-accent td-item-players">
                              <span className="td-label">👥 المشاركون</span>
                              <span className="td-value td-value-highlight">
                                {t.current_players || 0}
                                <span className="td-value-muted">
                                  {' '}
                                  / {t.max_players || 32}
                                </span>
                              </span>
                            </div>
                            {t.organizer && (
                              <div className="td-item">
                                <span className="td-label">🎯 المنظم</span>
                                <span className="td-value">{t.organizer}</span>
                              </div>
                            )}
                            {t.winner && (
                              <div className="td-item td-item-accent td-item-winner">
                                <span className="td-label">👑 الفائز</span>
                                <span className="td-value td-value-gold">
                                  {t.winner}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* الوصف */}
                        {t.description && (
                          <>
                            <div className="td-divider" />
                            <div className="td-section">
                              <div className="td-section-title">📝 الوصف</div>
                              <p className="td-description">{t.description}</p>
                            </div>
                          </>
                        )}

                        {/* معلومات إضافية */}
                        {(t.contact_info || t.chat_room_id) && (
                          <>
                            <div className="td-divider" />
                            <div className="td-section">
                              <div className="td-section-title">
                                مكان اقامة المبارايات ⏲
                              </div>
                              <div className="td-grid td-grid-2">
                                {t.chat_room_id && (
                                  <div className="td-item">
                                    <span className="td-label">
                                      🆔 غرفة البطولة
                                    </span>
                                    <span className="td-value">
                                      {t.chat_room_id}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </>
                        )}

                        {/* القوانين - عرض سريع داخل التفاصيل */}
                        <>
                          <div className="td-divider" />
                          <div className="td-section">
                            <div className="td-section-title">📜 القوانين</div>
                            <div className="td-rules-preview">
                              {[
                                {
                                  key: 'rule_round_32',
                                  icon: '1️⃣',
                                  label: 'دوري 32',
                                },
                                {
                                  key: 'rule_round_16',
                                  icon: '2️⃣',
                                  label: 'دوري 16',
                                },
                                {
                                  key: 'rule_round_8',
                                  icon: '3️⃣',
                                  label: 'دوري 8',
                                },
                                {
                                  key: 'rule_quarter',
                                  icon: '4️⃣',
                                  label: 'ربع النهائي',
                                },
                                {
                                  key: 'rule_semi',
                                  icon: '5️⃣',
                                  label: 'نصف النهائي',
                                },
                                {
                                  key: 'rule_final',
                                  icon: '🏆',
                                  label: 'النهائي',
                                },
                              ].map((stage) => {
                                const hasRule = t[stage.key];
                                return (
                                  <div
                                    key={stage.key}
                                    className={`td-rule-chip ${hasRule ? 'has-rule' : ''}`}
                                    title={hasRule || 'لم تحدد بعد'}
                                  >
                                    <span className="td-rule-chip-icon">
                                      {stage.icon}
                                    </span>
                                    <span className="td-rule-chip-label">
                                      {stage.label}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                            <button
                              className="td-rules-link-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailsCard(null);
                                setFlippedCard(null);
                                setRulesCard(tid);
                              }}
                            >
                              📜 عرض كل القوانين
                            </button>
                          </div>
                        </>

                        {/* التقييم - مع إمكانية التفاعل المباشر */}
                        <div className="td-divider" />
                        <div className="td-section">
                          <div className="td-section-title">⭐ التقييم</div>
                          <div className="td-rating-box">
                            <div className="td-stars">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <span
                                  key={s}
                                  className={`td-star ${(t.rating || 0) >= s ? 'filled' : ''} ${t.status === 'completed' && !t.rated_by?.includes(userId) ? 'interactive' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (
                                      t.status === 'completed' &&
                                      !t.rated_by?.includes(userId)
                                    ) {
                                      // تقييم مباشر بدون مودال
                                      handleRating(t, s, e);
                                    } else if (
                                      t.status === 'completed' &&
                                      t.rated_by?.includes(userId)
                                    ) {
                                      showToast(
                                        '⚠️ لقد قيّمت هذه البطولة بالفعل',
                                      );
                                    }
                                  }}
                                >
                                  ★
                                </span>
                              ))}
                            </div>
                            <span className="td-rating-text">
                              {t.rating > 0
                                ? `${t.rating}/5`
                                : t.status === 'completed' &&
                                    !t.rated_by?.includes(userId)
                                  ? 'اضغط على نجمة للتقييم'
                                  : 'لم يقيم بعد'}
                            </span>
                          </div>
                        </div>

                        {/* زر الإغلاق */}
                        <div className="td-divider" />
                        <button
                          className="td-close-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailsCard(null);
                          }}
                        >
                          ✕ إغلاق
                        </button>
                      </div>
                    </div>

                    {/* الوجه الخلفي - القوانين */}
                    <div
                      className={`tournament-item-back rules-back ${activeBack === 'rules' ? 'visible' : ''}`}
                    >
                      <div className="rules-back-scroll">
                        {/* رأس القوانين */}
                        <div className="rules-header">
                          <span className="rules-icon">📜</span>
                          <h3 className="rules-title">قوانين "{t.title}"</h3>
                          <p className="rules-subtitle">
                            قوانين خاصة بكل مرحلة من مراحل البطولة
                          </p>
                        </div>

                        {/* محتوى القوانين - مراحل البطولة */}
                        <div className="rules-content">
                          {[
                            {
                              key: 'rule_round_32',
                              label: 'دوري الـ 32',
                              icon: '1️⃣',
                              color: '#60a5fa',
                            },
                            {
                              key: 'rule_round_16',
                              label: 'دوري الـ 16',
                              icon: '2️⃣',
                              color: '#34d399',
                            },
                            {
                              key: 'rule_round_8',
                              label: 'دوري الثمانية',
                              icon: '3️⃣',
                              color: '#fbbf24',
                            },
                            {
                              key: 'rule_quarter',
                              label: 'ربع النهائي',
                              icon: '4️⃣',
                              color: '#f97316',
                            },
                            {
                              key: 'rule_semi',
                              label: 'نصف النهائي',
                              icon: '5️⃣',
                              color: '#a78bfa',
                            },
                            {
                              key: 'rule_final',
                              label: 'النهائي',
                              icon: '🏆',
                              color: '#f5c518',
                            },
                          ].map((stage) => {
                            const ruleText = t[stage.key];
                            return (
                              <div
                                key={stage.key}
                                className={`rules-stage-card ${!ruleText ? 'disabled' : ''}`}
                              >
                                <div
                                  className="rules-stage-header"
                                  style={{ borderColor: stage.color }}
                                >
                                  <span className="rules-stage-icon">
                                    {stage.icon}
                                  </span>
                                  <span
                                    className="rules-stage-label"
                                    style={{ color: stage.color }}
                                  >
                                    {stage.label}
                                  </span>
                                </div>
                                <div className="rules-stage-body">
                                  {ruleText ? (
                                    <p className="rules-stage-text">
                                      {ruleText}
                                    </p>
                                  ) : (
                                    <p className="rules-stage-empty">
                                      لم يتم تحديد قوانين لهذه المرحلة
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* زر الرجوع */}
                        <button
                          className="rules-back-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRulesCard(null);
                          }}
                        >
                          ← الرجوع للتفاصيل
                        </button>
                      </div>
                    </div>

                    {/* الوجه الخلفي - تأكيد الانسحاب */}
                    <div
                      className={`tournament-item-back withdraw-back ${activeBack === 'withdraw' ? 'visible' : ''}`}
                    >
                      <div className="tournament-back-content">
                        <div className="tournament-back-icon">⚠️</div>
                        <h3 className="tournament-back-title">
                          تأكيد الانسحاب
                        </h3>
                        <p className="tournament-back-desc">
                          هل أنت متأكد من الانسحاب من "{t.title}"؟
                        </p>
                        <div className="tournament-back-actions">
                          <button
                            className="tournament-back-btn cancel"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFlippedCard(null);
                            }}
                          >
                            إلغاء
                          </button>
                          <button
                            className="tournament-back-btn confirm"
                            onClick={(e) => handleWithdraw(t, e)}
                          >
                            تأكيد الانسحاب
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="tournament-empty">
              <div className="tournament-empty-icon">🎱</div>
              <h3>لا توجد بطولات</h3>
              <p>لا توجد بطولات تطابق بحثك</p>
            </div>
          )}
        </main>

        {/* Toast */}
        {toast && <div className="tournament-toast">{toast}</div>}

        {/* مودال التقييم */}
        {ratingModal && (
          <div
            className="tournament-modal-overlay"
            onClick={() => setRatingModal(null)}
          >
            <div
              className="tournament-modal"
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: 340 }}
            >
              <div className="tournament-modal-center">
                <div className="modal-icon">⭐</div>
                <h3>قيم البطولة</h3>
                <p>كيف كانت تجربتك في "{ratingModal.title}"؟</p>
                <div className="rating-stars-large">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <span
                      key={s}
                      className={`rating-star-large ${ratingHover >= s || ratingValue >= s ? 'filled' : 'empty'}`}
                      onMouseEnter={() => setRatingHover(s)}
                      onMouseLeave={() => setRatingHover(0)}
                      onClick={() => setRatingValue(s)}
                    >
                      ★
                    </span>
                  ))}
                </div>
                <div className="modal-actions-row">
                  <button
                    className="tournament-modal-btn secondary"
                    onClick={() => setRatingModal(null)}
                  >
                    تخطي
                  </button>
                  <button
                    className="tournament-modal-btn primary"
                    disabled={ratingValue === 0}
                    onClick={(e) => handleRating(ratingModal, ratingValue, e)}
                  >
                    إرسال
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Tournaments;
