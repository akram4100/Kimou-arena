// src/pages/users/TournamentChat.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  supabase,
  getChatMessages,
  subscribeToChat,
  sendChatMessage,
  uploadChatImage,
  banUserFromChat,
  unbanUserFromChat,
  isUserBannedFromChat,
  getBannedUsers,
  removePlayerFromTournament,
} from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import '../../styles/Tournaments.css';

const getAvatarUrl = (avatar, name) => {
  if (avatar && avatar !== 'null' && avatar !== 'undefined' && avatar !== '')
    return avatar;
  return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=40&rounded=true&name=${encodeURIComponent((name || 'U').substring(0, 2))}`;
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

const TournamentChat = () => {
  const navigate = useNavigate();
  const { tournamentId } = useParams();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageViewer, setImageViewer] = useState(null);
  const [members, setMembers] = useState(0);
  const [showMembers, setShowMembers] = useState(false); // لوحة الأعضاء
  const [memberDetails, setMemberDetails] = useState([]); // تفاصيل الأعضاء
  const [bannedUsers, setBannedUsers] = useState([]); // المستخدمين المحظورين
  const [isBanned, setIsBanned] = useState(false); // هل المستخدم الحالي محظور؟
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const chatChannelRef = useRef(null);

  const userId = auth.currentUser?.uid || sessionStorage.getItem('userId');
  const userRole = sessionStorage.getItem('userRole');
  const isOwner = userRole === 'owner';

  // جلب بيانات المستخدم الحالي من Supabase (الاسم والصورة الحقيقية)
  const [myName, setMyName] = useState(
    sessionStorage.getItem('userName') || '',
  );
  const [myAvatar, setMyAvatar] = useState(
    sessionStorage.getItem('userAvatar') || '',
  );
  useEffect(() => {
    if (!userId) return;
    supabase
      .from('users')
      .select('name, gamertag, avatar')
      .eq('uid', userId)
      .single()
      .then(({ data }) => {
        if (data) {
          const name = data.name || data.gamertag || 'مستخدم';
          const avatar = data.avatar || '';
          setMyName(name);
          setMyAvatar(avatar);
          sessionStorage.setItem('userName', name);
          if (avatar) sessionStorage.setItem('userAvatar', avatar);
        }
      });
  }, [userId]);

  // جلب بيانات البطولة
  useEffect(() => {
    const fetchTournament = async () => {
      const { data } = await supabase
        .from('tournaments')
        .select('*')
        .eq('tournament_id', tournamentId)
        .single();
      if (data) {
        setTournament(data);
        const participantList =
          data.approved_players || data.participants || [];
        setMembers(participantList.length);
        // جلب تفاصيل الأعضاء
        if (participantList.length > 0) {
          const { data: users } = await supabase
            .from('users')
            .select('uid, name, gamertag, avatar, role')
            .in('uid', participantList);
          if (users) setMemberDetails(users);
        }
        // جلب المحظورين
        const bans = await getBannedUsers(tournamentId);
        setBannedUsers(bans.map((b) => b.user_id));
        // هل أنا محظور؟
        const banned = await isUserBannedFromChat(tournamentId, userId);
        setIsBanned(banned);
      }
      setLoading(false);
    };
    fetchTournament();
  }, [tournamentId]);

  // جلب الرسائل
  useEffect(() => {
    getChatMessages(tournamentId).then(setMessages);
  }, [tournamentId]);

  // اشتراك في الرسائل الجديدة
  useEffect(() => {
    if (chatChannelRef.current) supabase.removeChannel(chatChannelRef.current);
    chatChannelRef.current = subscribeToChat(tournamentId, (newMsg) => {
      setMessages((prev) => [...prev, newMsg]);
    });
    return () => {
      if (chatChannelRef.current) {
        supabase.removeChannel(chatChannelRef.current);
        chatChannelRef.current = null;
      }
    };
  }, [tournamentId]);

  // التمرير لأسفل تلقائياً
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim() && !uploadingImage) return;
    setSending(true);
    const result = await sendChatMessage(
      tournamentId,
      userId,
      myName || sessionStorage.getItem('userName') || 'مستخدم',
      myAvatar || sessionStorage.getItem('userAvatar') || '',
      newMessage.trim(),
      null,
    );
    if (result.success) setNewMessage('');
    setSending(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDeleteMessage = async (msgId) => {
    if (!isOwner) return;
    await supabase.from('tournament_chat_messages').delete().eq('id', msgId);
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('حجم الصورة يجب أن لا يتجاوز 5 ميجابايت');
      return;
    }
    setUploadingImage(true);
    const imageUrl = await uploadChatImage(file, tournamentId);
    if (imageUrl) {
      await sendChatMessage(
        tournamentId,
        userId,
        myName || sessionStorage.getItem('userName') || 'مستخدم',
        myAvatar || sessionStorage.getItem('userAvatar') || '',
        null,
        imageUrl,
      );
    }
    setUploadingImage(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const time = d.toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    });
    if (isToday) return time;
    return `${d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })} ${time}`;
  };

  if (loading) {
    return (
      <div className="tournament-loading">
        <div className="loading-spinner" />
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>
          جاري تحميل الدردشة...
        </p>
      </div>
    );
  }

  if (isBanned) {
    return (
      <div
        className="chat-page"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      >
        <div
          className="chat-page-overlay"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ textAlign: 'center', padding: 40 }}>
            <span style={{ fontSize: 64, display: 'block', marginBottom: 16 }}>
              🚫
            </span>
            <h2
              style={{
                fontSize: 20,
                fontWeight: 800,
                color: '#fff',
                marginBottom: 8,
              }}
            >
              تم حظرك من الدردشة
            </h2>
            <p
              style={{
                fontSize: 14,
                color: 'rgba(255,255,255,0.5)',
                marginBottom: 24,
              }}
            >
              لا يمكنك المشاركة في هذه الدردشة حالياً
            </p>
            <button
              className="chat-back-btn"
              style={{ margin: '0 auto' }}
              onClick={() => navigate('/tournaments')}
            >
              ← العودة للبطولات
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="chat-page"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="chat-page-overlay">
        {/* الهيدر */}
        <header className="chat-header">
          <button
            className="chat-back-btn"
            onClick={() => navigate('/tournaments')}
          >
            ←
          </button>
          <div className="chat-header-info">
            <span className="chat-header-icon">🏆</span>
            <div>
              <h3 className="chat-header-title">
                {tournament?.title || 'دردشة البطولة'}
              </h3>
              <span
                className="chat-header-members"
                onClick={() => setShowMembers(true)}
              >
                👥 {members} مشارك{members !== 1 ? 'ون' : ''} • 💬 الدردشة
                الجماعية
              </span>
            </div>
          </div>
          {isOwner ? (
            <button
              className="chat-owner-settings-btn"
              onClick={() => setShowMembers(true)}
              title="إعدادات الدردشة"
            >
              ⚙️
            </button>
          ) : (
            <span
              style={{
                fontSize: 11,
                padding: '4px 10px',
                background: 'rgba(8a8faa,0.1)',
                borderRadius: 8,
                color: '#8a8faa',
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              🎯 عضو
            </span>
          )}
        </header>

        {/* منطقة الرسائل */}
        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="chat-empty">
              <span className="chat-empty-icon">💬</span>
              <p>لا توجد رسائل بعد</p>
              <span
                style={{
                  fontSize: 12,
                  color: 'rgba(255,255,255,0.25)',
                  marginTop: 4,
                }}
              >
                ابدأ المحادثة مع المشاركين في البطولة
              </span>
            </div>
          ) : (
            <>
              <div className="chat-date-divider">
                {new Date(messages[0].created_at).toDateString() ===
                new Date().toDateString()
                  ? 'اليوم'
                  : new Date(messages[0].created_at).toLocaleDateString(
                      'ar-EG',
                      { weekday: 'long', month: 'long', day: 'numeric' },
                    )}
              </div>
              {messages.map((msg, idx) => {
                const prevMsg = idx > 0 ? messages[idx - 1] : null;
                const showDate =
                  prevMsg &&
                  new Date(msg.created_at).toDateString() !==
                    new Date(prevMsg.created_at).toDateString();
                const member = memberDetails.find((m) => m.uid === msg.user_id);
                const roleBadge = member ? getRoleBadge(member.role) : null;
                return (
                  <React.Fragment key={msg.id}>
                    {showDate && (
                      <div className="chat-date-divider">
                        {new Date(msg.created_at).toLocaleDateString('ar-EG', {
                          weekday: 'long',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </div>
                    )}
                    <div
                      className={`chat-msg ${msg.user_id === userId ? 'chat-msg--own' : ''}`}
                    >
                      <img
                        className="chat-msg-avatar"
                        src={getAvatarUrl(msg.user_avatar, msg.user_name)}
                        alt={msg.user_name}
                      />
                      <div className="chat-msg-content">
                        <div className="chat-msg-user">
                          <div className="chat-msg-user-left">
                            <span className="chat-msg-user-name">
                              {msg.user_name}
                            </span>
                            {roleBadge && (
                              <span
                                className="chat-msg-role-badge"
                                style={{
                                  background: `${roleBadge.color}15`,
                                  color: roleBadge.color,
                                  border: `1px solid ${roleBadge.color}20`,
                                }}
                              >
                                {roleBadge.text}
                              </span>
                            )}
                          </div>
                          <div className="chat-msg-actions">
                            {isOwner && (
                              <>
                                <button
                                  className="chat-msg-action-btn"
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  title="حذف الرسالة"
                                >
                                  🗑
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        {msg.message && (
                          <div className="chat-msg-text">{msg.message}</div>
                        )}
                        {msg.image_url && (
                          <img
                            className="chat-msg-image"
                            src={msg.image_url}
                            alt="صورة"
                            onClick={() => setImageViewer(msg.image_url)}
                          />
                        )}
                        <div className="chat-msg-time">
                          {formatTime(msg.created_at)}
                        </div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* صندوق الإرسال */}
        <div className="chat-input-bar">
          <button
            className="chat-attach-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImage}
            title="إرفاق صورة"
          >
            {uploadingImage ? '⏳' : '📷'}
          </button>
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            onChange={handleImageSelect}
            hidden
          />
          <textarea
            className="chat-input"
            placeholder="اكتب رسالتك... (Enter للإرسال)"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            rows={1}
          />
          <button
            className="chat-send-btn"
            onClick={handleSend}
            disabled={sending || !newMessage.trim()}
          >
            {sending ? '⏳' : '➡'}
          </button>
        </div>

        {/* ===== لوحة الأعضاء وإعدادات المالك ===== */}
        {showMembers && (
          <div
            className="chat-members-overlay"
            onClick={() => setShowMembers(false)}
          >
            <div
              className="chat-members-panel"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="chat-members-header">
                <h3>👥 الأعضاء ({members})</h3>
                <button
                  className="chat-members-close"
                  onClick={() => setShowMembers(false)}
                >
                  ✕
                </button>
              </div>
              <div className="chat-members-list">
                {memberDetails.map((m) => {
                  const roleBadge = getRoleBadge(m.role);
                  const isBannedUser = bannedUsers.includes(m.uid);
                  return (
                    <div
                      key={m.uid}
                      className={`chat-member-item ${isBannedUser ? 'banned' : ''}`}
                    >
                      <img
                        className="chat-member-avatar"
                        src={getAvatarUrl(m.avatar, m.name || m.gamertag)}
                        alt=""
                      />
                      <div className="chat-member-info">
                        <div className="chat-member-name">
                          {m.name || m.gamertag}
                          <span
                            className="chat-member-role"
                            style={{ color: roleBadge.color }}
                          >
                            {roleBadge.text}
                          </span>
                        </div>
                        <div className="chat-member-gamertag">
                          @{m.gamertag}
                        </div>
                        {isBannedUser && (
                          <span className="chat-member-banned-tag">
                            🚫 محظور
                          </span>
                        )}
                      </div>
                      {isOwner && m.uid !== userId && (
                        <div className="chat-member-actions">
                          {isBannedUser ? (
                            <button
                              className="chat-member-action unban"
                              onClick={async () => {
                                await unbanUserFromChat(tournamentId, m.uid);
                                setBannedUsers((prev) =>
                                  prev.filter((id) => id !== m.uid),
                                );
                              }}
                            >
                              🔓 فك الحظر
                            </button>
                          ) : (
                            <>
                              <button
                                className="chat-member-action kick"
                                onClick={async () => {
                                  if (
                                    confirm(
                                      `هل أنت متأكد من طرد ${m.name || m.gamertag} من البطولة؟`,
                                    )
                                  ) {
                                    const res =
                                      await removePlayerFromTournament(
                                        tournamentId,
                                        m.uid,
                                      );
                                    if (res.success) {
                                      setMemberDetails((prev) =>
                                        prev.filter((mm) => mm.uid !== m.uid),
                                      );
                                      setMembers((prev) => prev - 1);
                                    }
                                  }
                                }}
                              >
                                🚫 طرد
                              </button>
                              <button
                                className="chat-member-action ban"
                                onClick={async () => {
                                  await banUserFromChat(
                                    tournamentId,
                                    m.uid,
                                    userId,
                                  );
                                  setBannedUsers((prev) => [...prev, m.uid]);
                                }}
                              >
                                🔇 حظر
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {memberDetails.length === 0 && (
                  <div className="chat-members-empty">لا يوجد أعضاء بعد</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* معاينة الصورة المكبرة */}
        {imageViewer && (
          <div
            className="chat-image-viewer-overlay"
            onClick={() => setImageViewer(null)}
          >
            <div
              className="chat-image-viewer"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="chat-image-viewer-close"
                onClick={() => setImageViewer(null)}
              >
                ✕
              </button>
              <img src={imageViewer} alt="صورة مكبرة" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TournamentChat;
