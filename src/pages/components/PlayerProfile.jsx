// src/pages/PlayerProfile.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import backgroundImage from '../../assets/kimouarena-bg.png';

const PlayerProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [player, setPlayer] = useState(null);
  const [userTournaments, setUserTournaments] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followingAction, setFollowingAction] = useState(false);
  
  const currentUserId = sessionStorage.getItem('userId');
  const currentUserRole = sessionStorage.getItem('userRole');
  const isOwnProfile = currentUserId === id;
  
  // تحديد مسار العودة حسب دور المستخدم
  const getBackPath = () => {
    if (currentUserRole === 'owner') {
      return '/owner-dashboard';
    } else if (currentUserRole === 'admin') {
      return '/admin-dashboard';
    } else {
      return '/dashboard';
    }
  };
  
  // التعامل مع الضغط على الشعار
  const handleLogoClick = () => {
    if (currentUserRole === 'owner') {
      navigate('/owner-dashboard');
    } else if (currentUserRole === 'admin') {
      navigate('/admin-dashboard');
    } else {
      navigate('/dashboard');
    }
  };
  
  // جلب بيانات اللاعب
  useEffect(() => {
    const fetchPlayerData = async () => {
      if (!id) {
        navigate(getBackPath());
        return;
      }
      
      setLoading(true);
      
      try {
        const { data: playerData, error: playerError } = await supabase
          .from('users')
          .select('*')
          .eq('uid', id)
          .single();
        
        if (playerError || !playerData) {
          navigate(getBackPath());
          return;
        }
        
        setPlayer(playerData);
        
        const { count: followers } = await supabase
          .from('followers')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', id);
        
        setFollowersCount(followers || 0);
        
        const { count: following } = await supabase
          .from('followers')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', id);
        
        setFollowingCount(following || 0);
        
        if (currentUserId && !isOwnProfile) {
          const { data: followCheck } = await supabase
            .from('followers')
            .select('*')
            .eq('follower_id', currentUserId)
            .eq('following_id', id)
            .maybeSingle();
          
          setIsFollowing(!!followCheck);
        }
        
        if (playerData.tournaments?.length) {
          const { data: tournaments } = await supabase
            .from('tournaments')
            .select('*')
            .in('tournament_id', playerData.tournaments.slice(0, 5));
          
          if (tournaments) setUserTournaments(tournaments);
        }
        
        setAchievements([
          { id: 1, name: 'الفائز ببطولة القاهرة', icon: '🏆', date: '2026-03-15', points: 500 },
          { id: 2, name: '100 فوز', icon: '🎯', date: '2026-02-10', points: 200 },
          { id: 3, name: 'خمسة انتصارات متتالية', icon: '🔥', date: '2026-01-20', points: 150 }
        ]);
        
      } catch (error) {
        console.error('Error fetching player:', error);
        navigate(getBackPath());
      } finally {
        setLoading(false);
      }
    };
    
    fetchPlayerData();
  }, [id, navigate, currentUserId, isOwnProfile]);
  
  const handleFollow = async () => {
    if (!currentUserId) {
      navigate('/login');
      return;
    }
    
    setFollowingAction(true);
    
    try {
      if (isFollowing) {
        const { error } = await supabase
          .from('followers')
          .delete()
          .eq('follower_id', currentUserId)
          .eq('following_id', id);
        
        if (error) throw error;
        
        setIsFollowing(false);
        setFollowersCount(prev => prev - 1);
      } else {
        const { error } = await supabase
          .from('followers')
          .insert({
            follower_id: currentUserId,
            following_id: id,
            created_at: new Date().toISOString()
          });
        
        if (error) throw error;
        
        setIsFollowing(true);
        setFollowersCount(prev => prev + 1);
      }
      
    } catch (error) {
      console.error('Follow error:', error);
    } finally {
      setFollowingAction(false);
    }
  };
  
  const getAvatarUrl = (avatar, name) => {
    if (avatar) return avatar;
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=150&rounded=true&name=${encodeURIComponent(name?.substring(0, 2) || 'U')}`;
  };
  
  const getRoleBadge = (role) => {
    switch(role) {
      case 'owner':
        return { icon: '👑', text: 'مالك المنصة', color: '#f5c518', bg: 'rgba(245, 197, 24, 0.15)' };
      case 'admin':
        return { icon: '🛡️', text: 'مشرف', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' };
      default:
        return { icon: '🎯',text:'لاعب', color: '#8a8faa', bg: 'rgba(138, 143, 170, 0.15)' };
    }
  };
  
  const roleBadge = getRoleBadge(player?.role);
  
  const stats = {
    matches: (player?.wins || 0) + (player?.losses || 0),
    wins: player?.wins || 0,
    losses: player?.losses || 0,
    winRate: player?.win_rate || 0,
    tournaments: player?.tournaments?.length || 0,
    totalPoints: player?.total_points || 0
  };
  
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0c14' }}>
        <div style={{ width: 48, height: 48, border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#f5c518', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }
  
  return (
    <div style={{ minHeight: '100vh', background: `url(${backgroundImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, rgba(0,0,0,0.85), rgba(0,0,0,0.75))', backdropFilter: 'blur(4px)' }}>
        
        {/* الهيدر */}
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', background: 'rgba(10,12,20,0.8)', backdropFilter: 'blur(8px)', borderBottom: '1px solid rgba(245,197,24,0.25)' }}>
          
          {/* زر الرجوع */}
          <button
            onClick={() => navigate(getBackPath())}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 16px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 30,
              color: '#fff',
              fontSize: 14,
              fontFamily: 'inherit',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(245,197,24,0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
          >
            <span>→</span>
            <span>رجوع</span>
          </button>
          
          {/* الشعار */}
          <div 
            style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }} 
            onClick={handleLogoClick}
          >
            <span style={{ fontSize: 28 }}>🎱</span>
            <span style={{ fontSize: 18, fontWeight: 800, background: 'linear-gradient(135deg, #f5c518, #c9960c)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>كيمو_أرينا</span>
          </div>
          
          <div style={{ width: 100 }}></div>
        </header>
        
        {/* صورة الغلاف */}
        <div style={{ height: 200, position: 'relative' }}>
          <div style={{ width: '100%', height: '100%', backgroundImage: player?.cover ? `url(${player.cover})` : 'linear-gradient(135deg, #8B5CF6, #4F46E5)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 80, background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)' }}></div>
          </div>
        </div>
        
        {/* المحتوى الرئيسي */}
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
          
          {/* صورة الأفتار والمعلومات الرئيسية */}
          <div style={{ display: 'flex', gap: 24, marginTop: -60, marginBottom: 32, position: 'relative', zIndex: 2, flexWrap: 'wrap' }}>
            
            {/* الأفتار */}
            <div style={{ width: 120, height: 120, borderRadius: '50%', overflow: 'hidden', border: '4px solid #f5c518', background: 'rgba(15,20,35,0.95)', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
              <img src={getAvatarUrl(player?.avatar, player?.name || player?.gamertag)} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            
            {/* المعلومات */}
            <div style={{ flex: 1, paddingTop: 16 }}>
              
              {/* الاسم وزر المتابعة وشارة الدور */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', marginBottom: 16 }}>
                <div>
                  <h1 style={{ fontSize: 28, fontWeight: 700, color: '#fff', margin: 0 }}>{player?.name || player?.gamertag}</h1>
                  <p style={{ fontSize: 14, color: '#f5c518', margin: '4px 0 0' }}>@{player?.gamertag}</p>
                </div>
                
                <div style={{ 
                  background: roleBadge.bg, 
                  padding: '6px 16px', 
                  borderRadius: 40, 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8,
                  border: `1px solid ${roleBadge.color}30`
                }}>
                  <span style={{ fontSize: 16 }}>{roleBadge.icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: roleBadge.color }}>{roleBadge.text}</span>
                </div>
                
                {!isOwnProfile && (
                  <button 
                    onClick={handleFollow}
                    disabled={followingAction}
                    style={{
                      padding: '8px 28px',
                      background: isFollowing ? 'rgba(46, 204, 113, 0.15)' : 'linear-gradient(135deg, #f5c518, #c9960c)',
                      border: isFollowing ? '1px solid rgba(46, 204, 113, 0.3)' : 'none',
                      borderRadius: 40,
                      color: isFollowing ? '#2ecc71' : '#000',
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: followingAction ? 'default' : 'pointer',
                      opacity: followingAction ? 0.6 : 1
                    }}
                  >
                    {followingAction ? 'جاري...' : (isFollowing ? '✓ متابَع' : '+ متابعة')}
                  </button>
                )}
              </div>
              
              {/* المتابعون والمتابَعين */}
              <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                <div style={{ background: 'linear-gradient(135deg, #1e3a5f, #0f2b44)', padding: '8px 20px', borderRadius: 40, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>👥</span>
                  <span style={{ fontWeight: 700, color: '#fff' }}>{followersCount}</span>
                  <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>متابع</span>
                </div>
                <div style={{ background: 'linear-gradient(135deg, #1e3a5f, #0f2b44)', padding: '8px 20px', borderRadius: 40, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>👤</span>
                  <span style={{ fontWeight: 700, color: '#fff' }}>{followingCount}</span>
                  <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>يتابع</span>
                </div>
              </div>
              
              {/* فقاعات: المستوى، البلد، البطولة */}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
                {player?.role !== 'owner' && player?.role !== 'admin' && (
                  <div style={{ background: 'rgba(245, 197, 24, 0.15)', padding: '6px 16px', borderRadius: 40, fontSize: 13, color: '#f5c518' }}>
                    ⭐ {player?.level || 'متوسط'}
                  </div>
                )}
                <div style={{ background: 'rgba(139, 92, 246, 0.15)', padding: '6px 16px', borderRadius: 40, fontSize: 13, color: '#a78bfa' }}>
                  🌍 {player?.country || '🇪🇬 مصر'}
                </div>
                <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '6px 16px', borderRadius: 40, fontSize: 13, color: '#10b981' }}>
                  🏆 {stats.tournaments} بطولة
                </div>
                <div style={{ background: 'rgba(239, 68, 68, 0.15)', padding: '6px 16px', borderRadius: 40, fontSize: 13, color: '#f87171' }}>
                  🎯 {stats.winRate}% فوز
                </div>
              </div>
              
              {/* نبذة */}
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', lineHeight: 1.5 }}>{player?.bio || 'لا توجد نبذة مضافة'}</p>
            </div>
          </div>
          
          {/* إحصائيات سريعة */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 40 }}>
            <div style={{ background: 'rgba(15,20,35,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>🎯</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#f5c518' }}>{stats.matches}</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>مباراة</div>
            </div>
            <div style={{ background: 'rgba(15,20,35,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>🏆</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#f5c518' }}>{stats.wins}</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>فوز</div>
            </div>
            <div style={{ background: 'rgba(15,20,35,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>💔</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#f5c518' }}>{stats.losses}</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>خسارة</div>
            </div>
            <div style={{ background: 'rgba(15,20,35,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>⭐</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#f5c518' }}>{stats.totalPoints.toLocaleString()}</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>نقاط</div>
            </div>
          </div>
          
          {/* الإنجازات والبطولات */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24, paddingBottom: 40 }}>
            
            {/* الإنجازات */}
            <div style={{ background: 'rgba(15,20,35,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: '#fff' }}>🏅 الإنجازات</h3>
                <span style={{ fontSize: 12, color: '#f5c518' }}>{achievements.length} إنجاز</span>
              </div>
              <div>
                {achievements.map(ach => (
                  <div key={ach.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ fontSize: 28 }}>{ach.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>{ach.name}</div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)' }}>{ach.date}</div>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#f5c518' }}>+{ach.points}</div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* البطولات */}
            <div style={{ background: 'rgba(15,20,35,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: '#fff' }}>🏆 البطولات</h3>
                <Link to={`/player/${id}/tournaments`} style={{ fontSize: 12, color: '#f5c518', textDecoration: 'none' }}>عرض الكل →</Link>
              </div>
              <div>
                {userTournaments.length > 0 ? (
                  userTournaments.map(tournament => (
                    <div key={tournament.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span style={{ fontSize: 28 }}>🏆</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>{tournament.title}</div>
                        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)' }}>{tournament.start_date}</div>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#f5c518' }}>{tournament.prize}</div>
                    </div>
                  ))
                ) : (
                  <div style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.5)' }}>لا توجد بطولات مشارك فيها</div>
                )}
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default PlayerProfile;