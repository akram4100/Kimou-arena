// src/components/AdminSidebar.jsx
import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const AdminSidebar = ({ isOpen, onClose, userData, onLogout, stats }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // منع التمرير والتفاعل مع الصفحة عند فتح السايدبار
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

  // إغلاق السايدبار عند تغيير المسار
  useEffect(() => {
    onClose();
  }, [location.pathname]);

  const getAvatarUrl = (avatar, name) => {
    if (avatar && avatar !== 'null' && avatar !== 'undefined') return avatar;
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&name=${encodeURIComponent((name || 'U').substring(0, 2))}`;
  };

  const menuItems = [
    { id: 'dashboard', name: 'الرئيسية', icon: '🏠', path: '/owner-dashboard' },
    {
      id: 'tournaments',
      name: 'البطولات',
      icon: '🏆',
      path: '/owner/tournaments',
    },
    {
      id: 'statistics',
      name: 'الإحصاءات',
      icon: '📊',
      path: '/owner/statistics',
    },
    {
      id: 'leaderboard',
      name: 'ترتيب المتصدرين',
      icon: '🥇',
      path: '/owner/leaderboard',
    },
    { id: 'create', name: 'إنشاء فعاليات', icon: '✨', path: '/owner/create' },
    { id: 'users', name: 'المستخدمون', icon: '👥', path: '/owner/users' },
    {
      id: 'chat',
      name: 'الدردشة',
      icon: '💬',
      path: '/owner/chat',
      badge: stats?.pendingRequests,
    },
    { id: 'settings', name: 'الإعدادات', icon: '⚙️', path: '/owner/settings' },
  ];

  const isActive = (path) => {
    if (path === '/owner-dashboard')
      return location.pathname === '/owner-dashboard';
    return location.pathname.startsWith(path);
  };

  const handleNavigation = (item) => {
    navigate(item.path);
    onClose();
  };

  return (
    <>
      {/* طبقة الإغماء - تمنع التفاعل مع الصفحة */}
      {isOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* السايدبار */}
      <aside className={`admin-sidebar ${isOpen ? 'open' : ''}`}>
        {/* رأس السايدبار */}
        <div className="admin-sidebar-header">
          <div
            className="admin-sidebar-brand"
            onClick={() => handleNavigation(menuItems[0])}
          >
            <span className="admin-sidebar-brand-icon">👑</span>
            <span className="admin-sidebar-brand-text">لوحة المالك</span>
          </div>
          <button
            className="admin-sidebar-close"
            onClick={onClose}
            aria-label="إغلاق القائمة"
          >
            ✕
          </button>
        </div>

        {/* شريط إحصائيات سريع */}
        {stats && (
          <div className="admin-sidebar-stats">
            <div className="ass-item">
              <span className="ass-num">{stats.totalTournaments}</span>
              <span className="ass-label">بطولات</span>
            </div>
            <div className="ass-item">
              <span className="ass-num">{stats.totalUsers}</span>
              <span className="ass-label">مستخدمين</span>
            </div>
            <div className="ass-item">
              <span className="ass-num ass-num--gold">
                {stats.pendingRequests}
              </span>
              <span className="ass-label">طلبات</span>
            </div>
          </div>
        )}

        {/* ملف المالك المصغر */}
        <div
          className="admin-profile-card"
          onClick={() => navigate('/owner/profile')}
        >
          <div className="admin-profile-card-inner">
            <div className="admin-profile-avatar">
              <img
                src={getAvatarUrl(
                  userData?.avatar,
                  userData?.name || userData?.gamertag,
                )}
                alt="Avatar"
              />
            </div>
            <div className="admin-profile-info">
              <h4>{userData?.name || userData?.gamertag || 'المالك'}</h4>
              <p>👑 مالك المنصة</p>
            </div>
          </div>
        </div>

        {/* الخط الفاصل */}
        <div className="admin-sidebar-divider" />

        {/* قائمة التنقل الرئيسية */}
        <nav className="admin-nav">
          {menuItems.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.id}
                className={`admin-nav-item ${active ? 'active' : ''}`}
                onClick={() => handleNavigation(item)}
              >
                <span className="admin-nav-item-icon">{item.icon}</span>
                <span className="admin-nav-item-text">{item.name}</span>
                {item.badge > 0 && (
                  <span className="admin-nav-badge">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* المنطقة السفلية */}
        <div className="admin-sidebar-footer">
          {/* زر إنشاء فعالية */}
          <button
            className="admin-quick-btn"
            onClick={() =>
              handleNavigation(menuItems.find((m) => m.id === 'create'))
            }
          >
            ✨ إنشاء فعالية
          </button>

          {/* زر تسجيل الخروج */}
          <button className="admin-logout-btn" onClick={onLogout}>
            <span className="admin-logout-icon">🚪</span>
            <span>تسجيل خروج</span>
          </button>

          {/* حقوق النشر */}
          <div className="admin-sidebar-copyright">
            <span>كيموارينا © 2026</span>
          </div>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
