// src/pages/admin/OwnerChat.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import AdminSidebar from '../../components/AdminSidebar';
import '../../styles/OwnerDashboard.css';
import '../../styles/app.css';

const OwnerChat = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [allTournaments, setAllTournaments] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatMessage, setChatMessage] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [stats, setStats] = useState(null);
  const chatEndRef = useRef(null);
  const chatChannelRef = useRef(null);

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
        if (tournaments) setAllTournaments(tournaments);

        setStats({
          totalTournaments: tournaments?.length || 0,
          totalUsers: 0,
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

  const openChat = async (tournament) => {
    setSelectedChat(tournament);
    const { getChatMessages } = await import('../../lib/supabase');
    const msgs = await getChatMessages(
      tournament.tournament_id || tournament.id,
    );
    setChatMessages(msgs);
  };

  const closeChat = () => {
    setSelectedChat(null);
    setChatMessages([]);
  };

  const handleSendChat = async () => {
    if (!chatMessage.trim() || !selectedChat) return;
    setSendingChat(true);
    const { sendChatMessage } = await import('../../lib/supabase');
    const tid = selectedChat.tournament_id || selectedChat.id;
    const ownerName =
      userData?.name || sessionStorage.getItem('userName') || 'المالك';
    const ownerAvatar = userData?.avatar || '';
    const res = await sendChatMessage(
      tid,
      userId,
      '👑 ' + ownerName,
      ownerAvatar,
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

  // اشتراك فوري
  useEffect(() => {
    if (!selectedChat) return;
    const tid = selectedChat.tournament_id || selectedChat.id;
    const subscribe = async () => {
      const { subscribeToChat } = await import('../../lib/supabase');
      if (chatChannelRef.current)
        supabase.removeChannel(chatChannelRef.current);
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

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const getAvatarUrl = (avatar, name) => {
    if (avatar && avatar !== 'null' && avatar !== 'undefined') return avatar;
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&name=${encodeURIComponent((name || 'U').substring(0, 2))}`;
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
                  💬 {selectedChat ? `دردشة: ${selectedChat.title}` : 'الدردشة'}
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
                  {!selectedChat ? (
                    <>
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
                          🏆 اختر بطولة للدردشة
                        </h3>
                      </div>
                      {allTournaments.filter(
                        (t) =>
                          (t.approved_players?.length || 0) > 0 ||
                          (t.participants?.length || 0) > 0,
                      ).length === 0 ? (
                        <div className="ocp-empty">
                          <span className="ocp-empty-icon">💬</span>
                          <p>لا توجد بطولات بدردشة نشطة</p>
                        </div>
                      ) : (
                        <div className="ocp-body">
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
                                <span className="ocp-tournament-item-icon">
                                  🏆
                                </span>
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
                      )}
                    </>
                  ) : (
                    <div className="ocp-chat" style={{ height: 500 }}>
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
                                src={getAvatarUrl(
                                  msg.user_avatar,
                                  msg.user_name,
                                )}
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
                                    alt=""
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
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default OwnerChat;
