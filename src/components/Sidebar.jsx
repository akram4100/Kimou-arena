// src/components/Sidebar.jsx
import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const Sidebar = ({
  isOpen,
  onClose,
  userData,
  userRole,
  activeMenu,
  onMenuClick,
  onLogout,
  menuItems,
}) => {
  const navigate = useNavigate();
  const sidebarRef = useRef(null);

  // منع التمرير عند فتح السايدبار
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const getAvatarUrl = (avatar, name) => {
    if (avatar && avatar !== 'null' && avatar !== 'undefined') return avatar;
    const encodedName = encodeURIComponent((name || 'U').substring(0, 2));
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&bold=true&name=${encodedName}`;
  };

  const getRoleIcon = () => {
    if (userRole === 'owner') return '👑';
    if (userRole === 'admin') return '🛡️';
    return '⭐';
  };

  const getRoleName = () => {
    if (userRole === 'owner') return 'مالك المنصة';
    if (userRole === 'admin') return 'مشرف';
    return userData?.level || 'متوسط';
  };

  const handleMenuClick = (item) => {
    onMenuClick(item.id);
    navigate(item.path);
    onClose();
  };

  const handleLogoClick = () => {
    const path =
      userRole === 'owner'
        ? '/owner-dashboard'
        : userRole === 'admin'
          ? '/admin-dashboard'
          : '/dashboard';
    navigate(path);
    onClose();
  };

  const stats = {
    points: userData?.total_points?.toLocaleString() || 0,
    tournaments: userData?.tournaments?.length || 0,
    wins: userData?.wins || 0,
  };

  return (
    <>
      {/* طبقة الإغماء */}
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}

      {/* السايدبار */}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* رأس السايدبار */}
        <div className="sidebar-header">
          <div className="sidebar-logo" onClick={handleLogoClick}>
            <span className="sidebar-logo-icon">🎱</span>
            <div className="sidebar-logo-text">
              <span className="sidebar-logo-title">كيموارينا</span>
              <span className="sidebar-logo-sub">منصة البلياردو العربية</span>
            </div>
          </div>
          <button
            className="sidebar-close"
            onClick={onClose}
            aria-label="إغلاق"
          >
            ✕
          </button>
        </div>

        {/* ملف المستخدم */}
        <div
          className="sidebar-profile"
          onClick={() => {
            navigate('/profile');
            onClose();
          }}
        >
          <div className="sidebar-profile-avatar">
            <img
              src={getAvatarUrl(
                userData?.avatar,
                userData?.name || userData?.gamertag,
              )}
              alt={userData?.name || 'Profile'}
            />
          </div>
          <div className="sidebar-profile-info">
            <h4 className="sidebar-profile-name">
              {userData?.name || userData?.gamertag || 'اللاعب'}
            </h4>
            <div className="sidebar-profile-badge">
              <span className="badge-icon">{getRoleIcon()}</span>
              <span className="badge-text">{getRoleName()}</span>
            </div>
          </div>
        </div>

        {/* إحصائيات سريعة */}
        <div className="sidebar-stats">
          <div className="sidebar-stat">
            <span className="sidebar-stat-value">{stats.points}</span>
            <span className="sidebar-stat-label">نقطة</span>
          </div>
          <div className="sidebar-stat-divider" />
          <div className="sidebar-stat">
            <span className="sidebar-stat-value">{stats.tournaments}</span>
            <span className="sidebar-stat-label">بطولة</span>
          </div>
          <div className="sidebar-stat-divider" />
          <div className="sidebar-stat">
            <span className="sidebar-stat-value">{stats.wins}</span>
            <span className="sidebar-stat-label">فوز</span>
          </div>
        </div>

        {/* قائمة التنقل */}
        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleMenuClick(item)}
              className={`sidebar-nav-item ${activeMenu === item.id ? 'active' : ''}`}
            >
              <span className="sidebar-nav-icon">{item.icon}</span>
              <span className="sidebar-nav-text">{item.name}</span>
            </button>
          ))}
        </nav>

        {/* تسجيل الخروج */}
        <button className="sidebar-logout" onClick={onLogout}>
          <span className="sidebar-logout-icon">🚪</span>
          <span>تسجيل خروج</span>
        </button>

        {/* تذييل */}
        <div className="sidebar-footer">
          <span className="sidebar-footer-text">© 2026 كيموارينا</span>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
