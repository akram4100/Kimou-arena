// src/pages/admin/OwnerSettings.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import AdminSidebar from '../../components/AdminSidebar';
import '../../styles/OwnerDashboard.css';
import '../../styles/app.css';

const DEFAULT_PLATFORM_SETTINGS = {
  siteName: 'كيموارينا',
  siteDescription: 'منصة بطولات البلياردو',
  contactEmail: '',
  supportPhone: '',
  facebookUrl: '',
  twitterUrl: '',
  instagramUrl: '',
  whatsappNumber: '',
  maintenanceMode: false,
  allowNewRegistrations: true,
  requireAdminApproval: true,
  maxPlayersPerTournament: 32,
  defaultMatchPoints: 10,
  primaryColor: '#f5c518',
  secondaryColor: '#10b981',
};

const OwnerSettings = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState(DEFAULT_PLATFORM_SETTINGS);
  const [logoPreview, setLogoPreview] = useState(null);
  const [toast, setToast] = useState(null);

  const userId = sessionStorage.getItem('userId');

  // Toast auto-dismiss
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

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

        // جلب إعدادات المنصة
        const { data: platform } = await supabase
          .from('platform_settings')
          .select('*')
          .maybeSingle();

        if (platform?.settings) {
          const saved =
            typeof platform.settings === 'string'
              ? JSON.parse(platform.settings)
              : platform.settings;
          setSettings({ ...DEFAULT_PLATFORM_SETTINGS, ...saved });
          if (saved.logo) setLogoPreview(saved.logo);
        }

        const { data: tournaments } = await supabase
          .from('tournaments')
          .select('waiting_list');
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

  const handleChange = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setLogoPreview(reader.result);
      reader.readAsDataURL(file);
      handleChange('logo', file);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const settingsToSave = { ...settings };
      let logoUrl = logoPreview;

      // رفع الشعار إذا كان ملف جديد
      if (settings.logo instanceof File) {
        const timestamp = Date.now();
        const ext = settings.logo.name.split('.').pop();
        const path = `platform/logo_${timestamp}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(path, settings.logo, { upsert: true });
        if (!uploadError) {
          const {
            data: { publicUrl },
          } = supabase.storage.from('avatars').getPublicUrl(path);
          logoUrl = publicUrl;
        }
        delete settingsToSave.logo;
        settingsToSave.logoUrl = logoUrl;
      } else {
        delete settingsToSave.logo;
      }

      const { error } = await supabase
        .from('platform_settings')
        .upsert(
          {
            id: 1,
            settings: JSON.stringify(settingsToSave),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' },
        );

      if (error) throw error;
      setToast({ type: 'success', message: '✅ تم حفظ إعدادات المنصة بنجاح!' });
    } catch (err) {
      console.error('Error saving platform settings:', err);
      setToast({ type: 'error', message: '❌ فشل حفظ الإعدادات' });
    } finally {
      setSaving(false);
    }
  };

  const renderField = (label, key, type = 'text', options = {}) => {
    const commonStyle = {
      width: '100%',
      padding: '10px 14px',
      background: 'rgba(255,255,255,0.05)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: 10,
      color: '#fff',
      fontSize: 14,
      fontFamily: 'inherit',
      outline: 'none',
      transition: 'border 0.2s',
    };

    return (
      <div style={{ marginBottom: 16 }}>
        <label
          style={{
            display: 'block',
            color: 'rgba(255,255,255,0.7)',
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 6,
          }}
        >
          {label}
        </label>
        {type === 'toggle' ? (
          <label className="switch" style={{ margin: 0 }}>
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={(e) => handleChange(key, e.target.checked)}
            />
            <span
              className="slider"
              style={{
                background: settings[key]
                  ? 'linear-gradient(135deg, var(--gold, #f5c518), var(--gold-dark, #c9960c))'
                  : 'rgba(255,255,255,0.2)',
              }}
            ></span>
          </label>
        ) : type === 'textarea' ? (
          <textarea
            value={settings[key] || ''}
            onChange={(e) => handleChange(key, e.target.value)}
            style={{ ...commonStyle, minHeight: 80, resize: 'vertical' }}
            dir="rtl"
          />
        ) : type === 'number' ? (
          <input
            type="number"
            value={settings[key]}
            onChange={(e) => handleChange(key, parseInt(e.target.value) || 0)}
            style={commonStyle}
            dir="ltr"
          />
        ) : type === 'color' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="color"
              value={settings[key] || '#f5c518'}
              onChange={(e) => handleChange(key, e.target.value)}
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
            />
            <span
              style={{
                color: 'rgba(255,255,255,0.5)',
                fontSize: 13,
                fontFamily: 'monospace',
              }}
            >
              {settings[key]}
            </span>
          </div>
        ) : type === 'file' ? (
          <div>
            {logoPreview && (
              <img
                src={logoPreview}
                alt="Logo"
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 12,
                  objectFit: 'cover',
                  marginBottom: 8,
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              />
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}
            />
          </div>
        ) : (
          <input
            type={type}
            value={settings[key] || ''}
            onChange={(e) => handleChange(key, e.target.value)}
            style={commonStyle}
            dir="rtl"
          />
        )}
      </div>
    );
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
                  ⚙️ إعدادات المنصة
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
                <div className="owner-chat-panel" style={{ padding: 24 }}>
                  {/* الإشعارات */}
                  {toast && (
                    <div
                      style={{
                        padding: '12px 16px',
                        borderRadius: 12,
                        fontSize: 14,
                        fontWeight: 500,
                        marginBottom: 16,
                        background:
                          toast.type === 'success'
                            ? 'rgba(46,204,113,0.15)'
                            : 'rgba(239,68,68,0.15)',
                        border: `1px solid ${toast.type === 'success' ? 'rgba(46,204,113,0.3)' : 'rgba(239,68,68,0.3)'}`,
                        color: toast.type === 'success' ? '#2ecc71' : '#ef4444',
                      }}
                    >
                      {toast.message}
                    </div>
                  )}

                  {/* تبويبات */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      marginBottom: 24,
                      flexWrap: 'wrap',
                    }}
                  >
                    {[
                      { id: 'general', label: '🔧 عام', icon: '🔧' },
                      { id: 'social', label: '🔗 روابط التواصل', icon: '🔗' },
                      { id: 'rules', label: '⚙️ قواعد المنصة', icon: '⚙️' },
                      { id: 'design', label: '🎨 التصميم', icon: '🎨' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        style={{
                          padding: '8px 20px',
                          background:
                            activeTab === tab.id
                              ? 'linear-gradient(135deg, #f5c518, #c9960c)'
                              : 'rgba(255,255,255,0.05)',
                          border: 'none',
                          borderRadius: 40,
                          color:
                            activeTab === tab.id
                              ? '#000'
                              : 'rgba(255,255,255,0.7)',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          transition: 'all 0.2s',
                        }}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* الإعدادات العامة */}
                  {activeTab === 'general' && (
                    <div style={{ maxWidth: 600 }}>
                      <h3
                        style={{
                          color: '#fff',
                          fontSize: 18,
                          fontWeight: 700,
                          margin: '0 0 20px',
                        }}
                      >
                        🔧 الإعدادات العامة
                      </h3>
                      {renderField('اسم المنصة', 'siteName')}
                      {renderField('وصف المنصة', 'siteDescription', 'textarea')}
                      {renderField(
                        'البريد الإلكتروني للتواصل',
                        'contactEmail',
                        'email',
                      )}
                      {renderField('رقم الدعم', 'supportPhone', 'tel')}
                      {renderField('شعار المنصة', 'logo', 'file')}
                      <div
                        style={{
                          borderTop: '1px solid rgba(255,255,255,0.08)',
                          margin: '20px 0',
                          paddingTop: 20,
                        }}
                      >
                        {renderField(
                          'وضع الصيانة',
                          'maintenanceMode',
                          'toggle',
                        )}
                        {renderField(
                          'السماح بالتسجيلات الجديدة',
                          'allowNewRegistrations',
                          'toggle',
                        )}
                        {renderField(
                          'طلب موافقة المشرف على التسجيل',
                          'requireAdminApproval',
                          'toggle',
                        )}
                      </div>
                    </div>
                  )}

                  {/* روابط التواصل */}
                  {activeTab === 'social' && (
                    <div style={{ maxWidth: 600 }}>
                      <h3
                        style={{
                          color: '#fff',
                          fontSize: 18,
                          fontWeight: 700,
                          margin: '0 0 20px',
                        }}
                      >
                        🔗 روابط التواصل الاجتماعي
                      </h3>
                      {renderField('رابط Facebook', 'facebookUrl', 'url')}
                      {renderField('رابط Twitter / X', 'twitterUrl', 'url')}
                      {renderField('رابط Instagram', 'instagramUrl', 'url')}
                      {renderField('رقم WhatsApp', 'whatsappNumber', 'tel')}
                    </div>
                  )}

                  {/* قواعد المنصة */}
                  {activeTab === 'rules' && (
                    <div style={{ maxWidth: 600 }}>
                      <h3
                        style={{
                          color: '#fff',
                          fontSize: 18,
                          fontWeight: 700,
                          margin: '0 0 20px',
                        }}
                      >
                        ⚙️ قواعد وإعدادات المنصة
                      </h3>
                      {renderField(
                        'الحد الأقصى للاعبين لكل بطولة',
                        'maxPlayersPerTournament',
                        'number',
                      )}
                      {renderField(
                        'النقاط الافتراضية لكل مباراة',
                        'defaultMatchPoints',
                        'number',
                      )}
                    </div>
                  )}

                  {/* التصميم */}
                  {activeTab === 'design' && (
                    <div style={{ maxWidth: 600 }}>
                      <h3
                        style={{
                          color: '#fff',
                          fontSize: 18,
                          fontWeight: 700,
                          margin: '0 0 20px',
                        }}
                      >
                        🎨 ألوان المنصة
                      </h3>
                      {renderField(
                        'اللون الأساسي (ذهبي)',
                        'primaryColor',
                        'color',
                      )}
                      {renderField(
                        'اللون الثانوي (أخضر)',
                        'secondaryColor',
                        'color',
                      )}
                    </div>
                  )}

                  {/* زر الحفظ */}
                  <div
                    style={{
                      marginTop: 32,
                      borderTop: '1px solid rgba(255,255,255,0.08)',
                      paddingTop: 24,
                    }}
                  >
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      style={{
                        padding: '14px 40px',
                        background: saving
                          ? 'rgba(255,255,255,0.1)'
                          : 'linear-gradient(135deg, #f5c518, #c9960c)',
                        border: 'none',
                        borderRadius: 40,
                        color: saving ? 'rgba(255,255,255,0.5)' : '#000',
                        fontSize: 15,
                        fontWeight: 700,
                        cursor: saving ? 'not-allowed' : 'pointer',
                        fontFamily: 'inherit',
                        transition: 'all 0.2s',
                      }}
                    >
                      {saving ? '⏳ جاري الحفظ...' : '💾 حفظ الإعدادات'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default OwnerSettings;
