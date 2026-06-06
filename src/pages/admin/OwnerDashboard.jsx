// src/pages/OwnerDashboard.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import AdminSidebar from '../../components/AdminSidebar';
import '../../styles/OwnerDashboard.css';
import '../../styles/app.css';

const OwnerDashboard = () => {
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [allTournaments, setAllTournaments] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [greeting, setGreeting] = useState('');
  const [showCreateTournament, setShowCreateTournament] = useState(false);

  // حالات البحث
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  // حالات الدردشة
  const [chatTab, setChatTab] = useState('approvals'); // 'approvals' | 'chat'
  const [selectedChat, setSelectedChat] = useState(null); // البطولة المختارة للدردشة
  const [chatMessages, setChatMessages] = useState([]);
  const [chatMessage, setChatMessage] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatEndRef = useRef(null);

  const userId = sessionStorage.getItem('userId');
  const chatChannelRef = useRef(null);

  // إغلاق القائمة الجانبية عند تغيير المسار
  useEffect(() => {
    setSidebarOpen(false);
  }, [navigate]);

  // تحديد التحية
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('صباح الخير');
    else if (hour < 18) setGreeting('مساء الخير');
    else setGreeting('مساء النور');
  }, []);

  // التحقق من صلاحية المالك
  useEffect(() => {
    const checkOwner = async () => {
      if (!userId) {
        navigate('/login');
        return;
      }
      const { data: user } = await supabase
        .from('users')
        .select('role')
        .eq('uid', userId)
        .single();
      if (user?.role !== 'owner') navigate('/dashboard');
    };
    checkOwner();
  }, [userId, navigate]);

  // جلب البيانات
  useEffect(() => {
    const fetchData = async () => {
      if (!userId) return;
      setLoading(true);
      try {
        const { data: user } = await supabase
          .from('users')
          .select('*')
          .eq('uid', userId)
          .single();
        if (user) setUserData(user);

        const { data: tournaments } = await supabase
          .from('tournaments')
          .select('*')
          .order('created_at', { ascending: false });
        if (tournaments) setAllTournaments(tournaments);

        const { data: users } = await supabase
          .from('users')
          .select(
            'uid, name, gamertag, avatar, level, role, total_points, email',
          )
          .order('total_points', { ascending: false });
        if (users) setAllUsers(users);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userId]);

  // البحث
  const handleSearch = useCallback(async () => {
    if (!searchTerm.trim() || searchTerm.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }
    setSearching(true);
    try {
      const filtered = allUsers.filter(
        (user) =>
          user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.gamertag?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.email?.toLowerCase().includes(searchTerm.toLowerCase()),
      );
      setSearchResults(filtered.slice(0, 10));
      setShowSearchResults(true);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setSearching(false);
    }
  }, [searchTerm, allUsers]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm) handleSearch();
      else setShowSearchResults(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm, handleSearch]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target)
      ) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const viewPlayerProfile = (playerId) => {
    setShowSearchResults(false);
    setSearchTerm('');
    navigate(`/player/${playerId}`);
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

  const stats = {
    totalUsers: allUsers.length,
    totalTournaments: allTournaments.length,
    activeTournaments: allTournaments.filter((t) => t.status === 'active')
      .length,
    totalPoints: allUsers.reduce((sum, u) => sum + (u.total_points || 0), 0),
    pendingRequests: allTournaments.reduce(
      (sum, t) => sum + (t.waiting_list?.length || 0),
      0,
    ),
  };

  const handleLogout = async () => {
    await auth.signOut();
    sessionStorage.clear();
    navigate('/login');
  };

  // ===== دوال الدردشة =====
  const openChat = async (tournament) => {
    setSelectedChat(tournament);
    setChatTab('chat');
    const { getChatMessages } = await import('../../lib/supabase');
    const msgs = await getChatMessages(
      tournament.tournament_id || tournament.id,
    );
    setChatMessages(msgs);
  };

  const closeChat = () => {
    setSelectedChat(null);
    setChatTab('approvals');
    setChatMessages([]);
  };

  const getOwnerName = () =>
    userData?.name || sessionStorage.getItem('userName') || 'المالك';
  const getOwnerAvatar = () => userData?.avatar || '';

  const handleSendChat = async () => {
    if (!chatMessage.trim() || !selectedChat) return;
    setSendingChat(true);
    const { sendChatMessage } = await import('../../lib/supabase');
    const tid = selectedChat.tournament_id || selectedChat.id;
    const res = await sendChatMessage(
      tid,
      userId,
      '👑 ' + getOwnerName(),
      getOwnerAvatar(),
      chatMessage.trim(),
      null,
    );
    if (res.success) setChatMessage('');
    setSendingChat(false);
  };

  const handleDeleteMessage = async (msgId) => {
    const { error } = await supabase
      .from('tournament_chat_messages')
      .delete()
      .eq('id', msgId);
    if (!error) setChatMessages((prev) => prev.filter((m) => m.id !== msgId));
  };

  // اشتراك في الرسائل الجديدة للدردشة المختارة
  useEffect(() => {
    if (!selectedChat) return;
    const tid = selectedChat.tournament_id || selectedChat.id;

    const subscribe = async () => {
      const { subscribeToChat } = await import('../../lib/supabase');
      if (chatChannelRef.current) {
        supabase.removeChannel(chatChannelRef.current);
      }
      chatChannelRef.current = subscribeToChat(tid, (newMsg) => {
        setChatMessages((prev) => [...prev, newMsg]);
      });
    };
    subscribe();

    return () => {
      if (chatChannelRef.current) {
        supabase.removeChannel(chatChannelRef.current);
        chatChannelRef.current = null;
      }
    };
  }, [selectedChat]);

  // التمرير لأسفل عند وصول رسائل جديدة
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const menuItems = [
    { id: 'dashboard', name: 'الرئيسية', icon: '🏠' },
    { id: 'tournaments', name: 'البطولات', icon: '🏆' },
    { id: 'statistics', name: 'الإحصاءات', icon: '📊' },
    { id: 'leaderboard', name: 'ترتيب المتصدرين', icon: '🥇' },
    { id: 'create', name: 'إنشاء فعاليات', icon: '✨' },
    { id: 'users', name: 'المستخدمون', icon: '👥' },
    { id: 'chat', name: 'الدردشة', icon: '💬', badge: stats.pendingRequests },
    { id: 'settings', name: 'الإعدادات', icon: '⚙️' },
  ];

  if (loading) {
    return (
      <div
        className="owner-page"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0a0c14',
        }}
      >
        <div className="tournament-loading">
          <div className="loading-spinner" />
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>
            جاري التحميل...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="owner-page"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="owner-page-overlay">
        <div className="owner-layout">
          {/* ==================== القائمة الجانبية القابلة للفتح والغلق ==================== */}
          <AdminSidebar
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            userData={userData}
            onLogout={handleLogout}
            stats={stats}
          />

          {/* ==================== المحتوى الرئيسي مع تأثير التعتيم ==================== */}
          <main className={`owner-main ${sidebarOpen ? 'blurred' : ''}`}>
            {/* الهيدر */}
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
                <div className="owner-search-wrap" ref={searchInputRef}>
                  <div className="owner-search-input-wrap">
                    <span className="owner-search-icon">🔍</span>
                    <input
                      type="text"
                      className="owner-search-input"
                      placeholder="ابحث عن لاعب..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onFocus={() => searchTerm && setShowSearchResults(true)}
                    />
                    {searching && (
                      <div
                        className="owner-search-spinner"
                        style={{ animation: 'spin 0.6s linear infinite' }}
                      />
                    )}
                  </div>
                  {showSearchResults && (
                    <div className="owner-search-results">
                      <div className="owner-search-results-header">
                        <span className="owner-search-results-title">
                          نتائج البحث
                        </span>
                        <span className="owner-search-results-count">
                          {searchResults.length} لاعب
                        </span>
                      </div>
                      {searchResults.length > 0 ? (
                        searchResults.map((player) => {
                          const roleBadge = getRoleBadge(player.role);
                          return (
                            <div
                              key={player.uid}
                              className="owner-search-result-item"
                              onClick={() => viewPlayerProfile(player.uid)}
                            >
                              <img
                                className="owner-search-result-avatar"
                                src={getAvatarUrl(
                                  player.avatar,
                                  player.name || player.gamertag,
                                )}
                                alt="avatar"
                              />
                              <div className="owner-search-result-info">
                                <div className="owner-search-result-name">
                                  {player.name || player.gamertag}
                                </div>
                                <div className="owner-search-result-gamertag">
                                  @{player.gamertag}
                                </div>
                              </div>
                              <div
                                className="owner-search-result-badge"
                                style={{
                                  background: `${roleBadge.color}15`,
                                  color: roleBadge.color,
                                }}
                              >
                                {roleBadge.text}
                              </div>
                              <div className="owner-search-result-points">
                                {player.total_points?.toLocaleString()} pts
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="owner-search-empty">
                          <span className="owner-search-empty-icon">🔍</span>
                          <p>لم يتم العثور على لاعبين</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div
                className="owner-user-info"
                onClick={() => navigate('/owner-profile')}
              >
                <div className="owner-user-avatar">
                  <img
                    src={getAvatarUrl(
                      userData?.avatar,
                      userData?.name || userData?.gamertag,
                    )}
                    alt="Avatar"
                  />
                </div>
                <span className="owner-user-name">
                  {userData?.name || userData?.gamertag}
                </span>
              </div>
            </header>

            {/* المحتوى */}
            <div className="owner-content">
              {/* ===== لوحة التحكم في الدردشة وطلبات الانضمام ===== */}
              <div className="owner-chat-panel">
                {/* تبويبات الدردشة */}
                <div className="ocp-tabs">
                  <button
                    className={`ocp-tab ${chatTab === 'approvals' ? 'active' : ''}`}
                    onClick={() => {
                      setChatTab('approvals');
                      setSelectedChat(null);
                    }}
                  >
                    👋 طلبات الانضمام
                    {stats.pendingRequests > 0 && (
                      <span className="ocp-tab-badge">
                        {stats.pendingRequests}
                      </span>
                    )}
                  </button>
                  <button
                    className={`ocp-tab ${chatTab === 'chat' ? 'active' : ''}`}
                    onClick={() => {
                      if (!selectedChat) setChatTab('approvals');
                    }}
                  >
                    💬 الدردشة
                    {selectedChat && (
                      <span className="ocp-tab-sub">
                        : {selectedChat.title}
                      </span>
                    )}
                  </button>
                  <button
                    className="ocp-tab ocp-tab--create"
                    onClick={() => navigate('/owner/create')}
                  >
                    ✨ إنشاء فعالية
                  </button>
                </div>

                {/* محتوى التبويب: طلبات الانضمام */}
                {chatTab === 'approvals' && (
                  <div className="ocp-body">
                    {allTournaments.filter(
                      (t) => (t.waiting_list?.length || 0) > 0,
                    ).length === 0 ? (
                      <div className="ocp-empty">
                        <span className="ocp-empty-icon">✅</span>
                        <p>لا توجد طلبات انتظار جديدة</p>
                        <span className="ocp-empty-sub">
                          جميع الطلبات تمت معالجتها
                        </span>
                      </div>
                    ) : (
                      allTournaments
                        .filter((t) => (t.waiting_list?.length || 0) > 0)
                        .map((t) => (
                          <div key={t.id} className="ocp-group">
                            <div className="ocp-group-header">
                              <span>🏆 {t.title}</span>
                              <span className="ocp-group-count">
                                {t.waiting_list.length} طلب
                              </span>
                            </div>
                            {t.waiting_list.map((uid) => {
                              const player = allUsers.find(
                                (u) => u.uid === uid,
                              );
                              return (
                                <div key={uid} className="ocp-request">
                                  <img
                                    className="ocp-request-avatar"
                                    src={getAvatarUrl(
                                      player?.avatar,
                                      player?.name || player?.gamertag,
                                    )}
                                    alt=""
                                  />
                                  <div className="ocp-request-info">
                                    <div className="ocp-request-name">
                                      {player?.name ||
                                        player?.gamertag ||
                                        'مستخدم'}
                                    </div>
                                    <div className="ocp-request-gamertag">
                                      @{player?.gamertag || '—'}
                                    </div>
                                  </div>
                                  <div className="ocp-request-actions">
                                    <button
                                      className="ocp-btn ocp-btn--approve"
                                      onClick={async () => {
                                        const { approvePlayer } =
                                          await import('../../lib/supabase');
                                        const res = await approvePlayer(
                                          t.tournament_id || t.id,
                                          uid,
                                        );
                                        if (res.success) {
                                          setAllTournaments((prev) =>
                                            prev.map((x) =>
                                              (x.tournament_id || x.id) ===
                                              (t.tournament_id || t.id)
                                                ? {
                                                    ...x,
                                                    waiting_list: (
                                                      x.waiting_list || []
                                                    ).filter((w) => w !== uid),
                                                    approved_players: [
                                                      ...(x.approved_players ||
                                                        []),
                                                      uid,
                                                    ],
                                                    participants: [
                                                      ...(x.participants || []),
                                                      uid,
                                                    ],
                                                    current_players:
                                                      (x.current_players || 0) +
                                                      1,
                                                  }
                                                : x,
                                            ),
                                          );
                                        }
                                      }}
                                    >
                                      ✅
                                    </button>
                                    <button
                                      className="ocp-btn ocp-btn--reject"
                                      onClick={async () => {
                                        const { rejectPlayer } =
                                          await import('../../lib/supabase');
                                        const res = await rejectPlayer(
                                          t.tournament_id || t.id,
                                          uid,
                                        );
                                        if (res.success) {
                                          setAllTournaments((prev) =>
                                            prev.map((x) =>
                                              (x.tournament_id || x.id) ===
                                              (t.tournament_id || t.id)
                                                ? {
                                                    ...x,
                                                    waiting_list: (
                                                      x.waiting_list || []
                                                    ).filter((w) => w !== uid),
                                                  }
                                                : x,
                                            ),
                                          );
                                        }
                                      }}
                                    >
                                      ❌
                                    </button>
                                    <button
                                      className="ocp-btn ocp-btn--msg"
                                      onClick={() => openChat(t)}
                                    >
                                      💬
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))
                    )}
                  </div>
                )}

                {/* محتوى التبويب: الدردشة */}
                {chatTab === 'chat' && selectedChat && (
                  <div className="ocp-chat">
                    {/* هيدر الدردشة */}
                    <div className="ocp-chat-header">
                      <button className="ocp-chat-back" onClick={closeChat}>
                        ←
                      </button>
                      <div className="ocp-chat-header-info">
                        <span className="ocp-chat-header-icon">🏆</span>
                        <div>
                          <div className="ocp-chat-header-title">
                            {selectedChat.title}
                          </div>
                          <div className="ocp-chat-header-meta">
                            {chatMessages.length} رسالة
                          </div>
                        </div>
                      </div>
                      <button
                        className="ocp-chat-open-btn"
                        onClick={() =>
                          navigate(
                            `/tournament-chat/${selectedChat.tournament_id || selectedChat.id}`,
                          )
                        }
                      >
                        🖥 فتح في صفحة كاملة
                      </button>
                    </div>

                    {/* الرسائل */}
                    <div className="ocp-chat-messages">
                      {chatMessages.length === 0 ? (
                        <div className="ocp-empty">
                          <span className="ocp-empty-icon">💬</span>
                          <p>لا توجد رسائل بعد</p>
                        </div>
                      ) : (
                        chatMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`ocp-msg ${msg.user_id === userId ? 'ocp-msg--own' : ''}`}
                          >
                            <img
                              className="ocp-msg-avatar"
                              src={getAvatarUrl(msg.user_avatar, msg.user_name)}
                              alt=""
                            />
                            <div className="ocp-msg-content">
                              <div className="ocp-msg-user">
                                {msg.user_name}
                                <button
                                  className="ocp-msg-delete"
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  title="حذف"
                                >
                                  ✕
                                </button>
                              </div>
                              {msg.message && (
                                <div className="ocp-msg-text">
                                  {msg.message}
                                </div>
                              )}
                              {msg.image_url && (
                                <img
                                  className="ocp-msg-image"
                                  src={msg.image_url}
                                  alt="صورة"
                                  onClick={() =>
                                    window.open(msg.image_url, '_blank')
                                  }
                                />
                              )}
                              <div className="ocp-msg-time">
                                {new Date(msg.created_at).toLocaleTimeString(
                                  'ar-EG',
                                  { hour: '2-digit', minute: '2-digit' },
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {/* صندوق الإرسال */}
                    <div className="ocp-chat-input">
                      <input
                        className="ocp-chat-input-field"
                        placeholder="اكتب رسالة..."
                        value={chatMessage}
                        onChange={(e) => setChatMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendChat();
                          }
                        }}
                      />
                      <button
                        className="ocp-chat-send"
                        onClick={handleSendChat}
                        disabled={sendingChat || !chatMessage.trim()}
                      >
                        {sendingChat ? '⏳' : '➡'}
                      </button>
                    </div>
                  </div>
                )}

                {/* إذا كانت الدردشة مفتوحة بدون اختيار بطولة */}
                {chatTab === 'chat' && !selectedChat && (
                  <div className="ocp-body">
                    <div className="ocp-empty">
                      <span className="ocp-empty-icon">💬</span>
                      <p>اختر بطولة للدخول إلى دردشتها</p>
                      <span className="ocp-empty-sub">
                        يمكنك الضغط على 💬 بجانب أي طلب أو فتح قائمة البطولات
                        أدناه
                      </span>
                    </div>
                    <div className="ocp-tournament-list">
                      {allTournaments
                        .filter(
                          (t) =>
                            (t.approved_players?.length || 0) > 0 ||
                            (t.participants?.length || 0) > 0,
                        )
                        .map((t) => (
                          <div
                            key={t.id}
                            className="ocp-tournament-item"
                            onClick={() => openChat(t)}
                          >
                            <span className="ocp-tournament-item-icon">🏆</span>
                            <div className="ocp-tournament-item-info">
                              <div className="ocp-tournament-item-title">
                                {t.title}
                              </div>
                              <div className="ocp-tournament-item-meta">
                                {t.approved_players?.length ||
                                  t.participants?.length ||
                                  0}{' '}
                                مشارك
                              </div>
                            </div>
                            <button className="ocp-tournament-item-btn">
                              💬 فتح الدردشة
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ===== إحصائيات سريعة ===== */}
              <div className="owner-stats-grid" style={{ marginTop: 20 }}>
                <div className="owner-stat-card">
                  <div className="owner-stat-icon">👥</div>
                  <div className="owner-stat-number">{stats.totalUsers}</div>
                  <div className="owner-stat-label">إجمالي المستخدمين</div>
                </div>
                <div className="owner-stat-card">
                  <div className="owner-stat-icon">🏆</div>
                  <div className="owner-stat-number">
                    {stats.totalTournaments}
                  </div>
                  <div className="owner-stat-label">إجمالي البطولات</div>
                </div>
                <div className="owner-stat-card">
                  <div className="owner-stat-icon">🎯</div>
                  <div className="owner-stat-number">
                    {stats.activeTournaments}
                  </div>
                  <div className="owner-stat-label">بطولات نشطة</div>
                </div>
                <div className="owner-stat-card">
                  <div className="owner-stat-icon">⭐</div>
                  <div className="owner-stat-number">
                    {stats.totalPoints.toLocaleString()}
                  </div>
                  <div className="owner-stat-label">إجمالي النقاط</div>
                </div>
              </div>

              {/* ===== آخر المستخدمين ===== */}
              <div className="owner-list-card">
                <div className="owner-list-header">
                  <h3 className="owner-list-title">👥 أحدث المستخدمين</h3>
                  <button
                    className="owner-list-view-all"
                    onClick={() => setActiveTab('users')}
                  >
                    عرض الكل →
                  </button>
                </div>
                <div>
                  {allUsers.slice(0, 5).map((user) => {
                    const roleBadge = getRoleBadge(user.role);
                    return (
                      <div
                        key={user.uid}
                        className="owner-list-item"
                        onClick={() => viewPlayerProfile(user.uid)}
                      >
                        <img
                          className="owner-list-user-avatar"
                          src={getAvatarUrl(
                            user.avatar,
                            user.name || user.gamertag,
                          )}
                          alt="avatar"
                        />
                        <div className="owner-list-user-info">
                          <div className="owner-list-user-name">
                            {user.name || user.gamertag}
                          </div>
                          <div className="owner-list-user-gamertag">
                            @{user.gamertag}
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
                          {user.total_points?.toLocaleString()} pts
                        </div>
                      </div>
                    );
                  })}
                  {allUsers.length === 0 && (
                    <div className="owner-list-empty">لا يوجد مستخدمين</div>
                  )}
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default OwnerDashboard;
