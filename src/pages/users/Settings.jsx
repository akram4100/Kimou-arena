// src/pages/users/Settings.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import Sidebar from '../../components/Sidebar';
import '../../styles/Settings.css';

const DEFAULT_SETTINGS = {
  notifications: {
    email: true,
    push: true,
    tournament: true,
    matches: true,
    promotions: false,
    friendRequests: true,
    newFollowers: true,
  },
  privacy: {
    showEmail: false,
    showPhone: false,
    showStats: true,
    allowMessages: true,
    allowFriendRequests: true,
    visibleInSearch: true,
    showOnlineStatus: true,
  },
  appearance: {
    darkMode: true,
    animations: true,
    soundEffects: true,
    compactView: false,
  },
  gameplay: {
    autoAccept: false,
    showTips: true,
    confirmBeforeStart: true,
    saveReplays: true,
  },
};

const Settings = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState('settings');
  const [activeTab, setActiveTab] = useState('notifications');
  const [saveStatus, setSaveStatus] = useState('');
  const [showBackToTop, setShowBackToTop] = useState(false);

  const userId = sessionStorage.getItem('userId');
  const userGamertag = sessionStorage.getItem('userGamertag');
  const userRole = sessionStorage.getItem('userRole');
  const userAvatar = sessionStorage.getItem('userAvatar');

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  // مراقبة التمرير
  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // تحميل الإعدادات من Supabase
  useEffect(() => {
    const loadSettings = async () => {
      if (!userId) {
        navigate('/login');
        return;
      }
      setLoading(true);
      try {
        // جلب الإعدادات من localStorage أولاً كنسخة احتياطية
        const localSettings = localStorage.getItem('userSettings');
        if (localSettings) {
          setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(localSettings) });
        }

        // جلب الإعدادات من Supabase
        const { data, error } = await supabase
          .from('users')
          .select('settings')
          .eq('uid', userId)
          .maybeSingle();

        if (!error && data?.settings) {
          const dbSettings =
            typeof data.settings === 'string'
              ? JSON.parse(data.settings)
              : data.settings;
          const merged = {
            ...DEFAULT_SETTINGS,
            ...dbSettings,
            notifications: {
              ...DEFAULT_SETTINGS.notifications,
              ...(dbSettings.notifications || {}),
            },
            privacy: {
              ...DEFAULT_SETTINGS.privacy,
              ...(dbSettings.privacy || {}),
            },
            appearance: {
              ...DEFAULT_SETTINGS.appearance,
              ...(dbSettings.appearance || {}),
            },
            gameplay: {
              ...DEFAULT_SETTINGS.gameplay,
              ...(dbSettings.gameplay || {}),
            },
          };
          setSettings(merged);
          localStorage.setItem('userSettings', JSON.stringify(merged));
        }
      } catch (err) {
        console.error('Error loading settings:', err);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, [userId, navigate]);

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
    if (userAvatar) return userAvatar;
    const encodedName = encodeURIComponent(
      (userGamertag || 'U').substring(0, 2),
    );
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&bold=true&name=${encodedName}`;
  };

  const handleNotificationChange = (key) => {
    setSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        [key]: !settings.notifications[key],
      },
    });
  };

  const handlePrivacyChange = (key) => {
    setSettings({
      ...settings,
      privacy: { ...settings.privacy, [key]: !settings.privacy[key] },
    });
  };

  const handleAppearanceChange = (key) => {
    setSettings({
      ...settings,
      appearance: { ...settings.appearance, [key]: !settings.appearance[key] },
    });
  };

  const handleGameplayChange = (key) => {
    setSettings({
      ...settings,
      gameplay: { ...settings.gameplay, [key]: !settings.gameplay[key] },
    });
  };

  const saveSettingsToDB = async (newSettings) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({
          settings: JSON.stringify(newSettings),
          updated_at: new Date().toISOString(),
        })
        .eq('uid', userId);
      if (error) throw error;
    } catch (err) {
      console.error('Error saving settings to DB:', err);
      throw err;
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      localStorage.setItem('userSettings', JSON.stringify(settings));
      await saveSettingsToDB(settings);
      setSaveStatus('✅ تم حفظ الإعدادات بنجاح!');
    } catch (err) {
      setSaveStatus('❌ فشل حفظ الإعدادات، تم الحفظ محلياً');
      localStorage.setItem('userSettings', JSON.stringify(settings));
    } finally {
      setSaving(false);
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

  const handleResetSettings = () => {
    if (
      window.confirm(
        '⚠️ هل أنت متأكد من إعادة تعيين جميع الإعدادات إلى الوضع الافتراضي؟',
      )
    ) {
      setSettings(DEFAULT_SETTINGS);
      localStorage.setItem('userSettings', JSON.stringify(DEFAULT_SETTINGS));
      saveSettingsToDB(DEFAULT_SETTINGS).catch(console.error);
      setSaveStatus('✅ تم إعادة تعيين الإعدادات إلى الوضع الافتراضي!');
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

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
      <div className="settings-loading">
        <div className="loading-spinner"></div>
        <p>جاري تحميل الإعدادات...</p>
      </div>
    );
  }

  return (
    <div
      className="settings-root"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="settings-overlay">
        {/* الهيدر العلوي */}
        <header className="settings-header">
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
            <span className="navbar-title">الإعدادات</span>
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
          userData={{
            name: userGamertag || 'اللاعب',
            level: sessionStorage.getItem('userLevel') || 'متوسط',
            avatar: getCurrentUserAvatar(),
          }}
          userRole={userRole}
          activeMenu={activeMenu}
          onMenuClick={setActiveMenu}
          onLogout={handleLogout}
          menuItems={menuItems}
        />

        {/* المحتوى الرئيسي */}
        <main className="settings-main">
          <div className="settings-header-section">
            <h1>⚙️ الإعدادات</h1>
            <p>خصص تجربتك في منصة كيموارينا</p>
          </div>

          {saveStatus && (
            <div className="save-status success">{saveStatus}</div>
          )}

          {/* تبويبات الإعدادات */}
          <div className="settings-tabs">
            <button
              className={`tab-btn ${activeTab === 'notifications' ? 'active' : ''}`}
              onClick={() => setActiveTab('notifications')}
            >
              🔔 الإشعارات
            </button>
            <button
              className={`tab-btn ${activeTab === 'privacy' ? 'active' : ''}`}
              onClick={() => setActiveTab('privacy')}
            >
              🔒 الخصوصية
            </button>
            <button
              className={`tab-btn ${activeTab === 'appearance' ? 'active' : ''}`}
              onClick={() => setActiveTab('appearance')}
            >
              🎨 المظهر
            </button>
            <button
              className={`tab-btn ${activeTab === 'gameplay' ? 'active' : ''}`}
              onClick={() => setActiveTab('gameplay')}
            >
              🎮 إعدادات اللعب
            </button>
          </div>

          {/* قسم الإشعارات */}
          {activeTab === 'notifications' && (
            <div className="settings-section">
              <h2>🔔 الإشعارات</h2>
              <div className="settings-list">
                <div className="setting-item">
                  <div className="setting-info">
                    <label>إشعارات البريد الإلكتروني</label>
                    <p>استلام إشعارات عبر البريد الإلكتروني</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.notifications.email}
                      onChange={() => handleNotificationChange('email')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>إشعارات فورية</label>
                    <p>استلام إشعارات فورية على المتصفح</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.notifications.push}
                      onChange={() => handleNotificationChange('push')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>إشعارات البطولات</label>
                    <p>تنبيهات حول البطولات الجديدة والقادمة</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.notifications.tournament}
                      onChange={() => handleNotificationChange('tournament')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>إشعارات المباريات</label>
                    <p>نتائج المباريات والتحديثات</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.notifications.matches}
                      onChange={() => handleNotificationChange('matches')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>طلبات الصداقة</label>
                    <p>إشعارات عند استلام طلبات صداقة جديدة</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.notifications.friendRequests}
                      onChange={() =>
                        handleNotificationChange('friendRequests')
                      }
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>متابعون جدد</label>
                    <p>إشعارات عند متابعة لاعبين لك</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.notifications.newFollowers}
                      onChange={() => handleNotificationChange('newFollowers')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>عروض وترقيات</label>
                    <p>إشعارات حول العروض الخاصة والترقيات</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.notifications.promotions}
                      onChange={() => handleNotificationChange('promotions')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* قسم الخصوصية */}
          {activeTab === 'privacy' && (
            <div className="settings-section">
              <h2>🔒 الخصوصية</h2>
              <div className="settings-list">
                <div className="setting-item">
                  <div className="setting-info">
                    <label>عرض البريد الإلكتروني</label>
                    <p>السماح للآخرين برؤية بريدي الإلكتروني</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.privacy.showEmail}
                      onChange={() => handlePrivacyChange('showEmail')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>عرض رقم الهاتف</label>
                    <p>السماح للآخرين برؤية رقم هاتفي</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.privacy.showPhone}
                      onChange={() => handlePrivacyChange('showPhone')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>عرض الإحصائيات العامة</label>
                    <p>السماح للآخرين برؤية إحصائياتي</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.privacy.showStats}
                      onChange={() => handlePrivacyChange('showStats')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>السماح بالرسائل</label>
                    <p>السماح للاعبين الآخرين بإرسال رسائل لي</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.privacy.allowMessages}
                      onChange={() => handlePrivacyChange('allowMessages')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>السماح بطلبات الصداقة</label>
                    <p>السماح للآخرين بإرسال طلبات صداقة</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.privacy.allowFriendRequests}
                      onChange={() =>
                        handlePrivacyChange('allowFriendRequests')
                      }
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>ظهور في البحث</label>
                    <p>السماح بظهور ملفي الشخصي في نتائج البحث</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.privacy.visibleInSearch}
                      onChange={() => handlePrivacyChange('visibleInSearch')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>عرض حالة الاتصال</label>
                    <p>السماح للآخرين برؤية حالتك (متصل/غير متصل)</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.privacy.showOnlineStatus}
                      onChange={() => handlePrivacyChange('showOnlineStatus')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* قسم المظهر */}
          {activeTab === 'appearance' && (
            <div className="settings-section">
              <h2>🎨 المظهر</h2>
              <div className="settings-list">
                <div className="setting-item">
                  <div className="setting-info">
                    <label>الوضع الليلي</label>
                    <p>تفعيل الوضع المظلم للتطبيق</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.appearance.darkMode}
                      onChange={() => handleAppearanceChange('darkMode')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>الرسوم المتحركة</label>
                    <p>تفعيل تأثيرات الحركة في التطبيق</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.appearance.animations}
                      onChange={() => handleAppearanceChange('animations')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>المؤثرات الصوتية</label>
                    <p>تفعيل الأصوات في اللعبة</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.appearance.soundEffects}
                      onChange={() => handleAppearanceChange('soundEffects')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>عرض مضغوط</label>
                    <p>تقليل المسافات والهوامش لعرض محتوى أكثر</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.appearance.compactView}
                      onChange={() => handleAppearanceChange('compactView')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* قسم إعدادات اللعب */}
          {activeTab === 'gameplay' && (
            <div className="settings-section">
              <h2>🎮 إعدادات اللعب</h2>
              <div className="settings-list">
                <div className="setting-item">
                  <div className="setting-info">
                    <label>قبول التحديات تلقائياً</label>
                    <p>قبول تحديات المباريات بدون تأكيد يدوي</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.gameplay.autoAccept}
                      onChange={() => handleGameplayChange('autoAccept')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>عرض نصائح اللعب</label>
                    <p>عرض نصائح وإرشادات أثناء اللعب</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.gameplay.showTips}
                      onChange={() => handleGameplayChange('showTips')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>تأكيد قبل بدء المباراة</label>
                    <p>طلب تأكيد قبل بدء المباراة</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.gameplay.confirmBeforeStart}
                      onChange={() =>
                        handleGameplayChange('confirmBeforeStart')
                      }
                    />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="setting-item">
                  <div className="setting-info">
                    <label>حفظ تسجيلات المباريات</label>
                    <p>حفظ تسجيلات المباريات تلقائياً</p>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings.gameplay.saveReplays}
                      onChange={() => handleGameplayChange('saveReplays')}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* معلومات الحساب */}
          <div className="account-info-section">
            <h2>ℹ️ معلومات الحساب</h2>
            <div className="account-details">
              <div className="account-item">
                <span className="account-label">📧 البريد الإلكتروني:</span>
                <span className="account-value">
                  {sessionStorage.getItem('userEmail') || 'غير محدد'}
                </span>
              </div>
              <div className="account-item">
                <span className="account-label">🎯 معرف اللاعب:</span>
                <span className="account-value">@{userGamertag}</span>
              </div>
              <div className="account-item">
                <span className="account-label">📅 تاريخ الانضمام:</span>
                <span className="account-value">15 يناير 2024</span>
              </div>
              <div className="account-item">
                <span className="account-label">🔐 آخر تسجيل دخول:</span>
                <span className="account-value">اليوم</span>
              </div>
            </div>
          </div>

          {/* أزرار الإجراءات */}
          <div className="settings-actions">
            <button
              className="save-settings-btn"
              onClick={handleSaveSettings}
              disabled={saving}
            >
              {saving ? '⏳ جاري الحفظ...' : '💾 حفظ الإعدادات'}
            </button>
            <button
              className="reset-settings-btn"
              onClick={handleResetSettings}
              disabled={saving}
            >
              🔄 إعادة تعيين
            </button>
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

export default Settings;
