// src/pages/users/Profile.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, updateUser } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import Sidebar from '../../components/Sidebar';
import '../../styles/Profile.css';

const Profile = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState('profile');
  const [editMode, setEditMode] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    gamertag: '',
    email: '',
    age: '',
    country: '🇪🇬 مصر',
    level: 'Intermediate',
    bio: '',
    phone: '',
    city: '',
  });

  const userId = sessionStorage.getItem('userId');
  const userGamertag = sessionStorage.getItem('userGamertag');
  const userRole = sessionStorage.getItem('userRole');

  // مراقبة التمرير
  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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

    // تنظيف عند إلغاء المكون
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [sidebarOpen]);

  // جلب بيانات المستخدم
  useEffect(() => {
    const fetchUserData = async () => {
      if (!userId) {
        navigate('/login');
        return;
      }
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('uid', userId)
          .single();
        if (error) throw error;
        setUserData(data);
        setFormData({
          name: data.name || '',
          gamertag: data.gamertag || userGamertag || '',
          email: data.email || '',
          age: data.age || '',
          country: data.country || '🇪🇬 مصر',
          level: data.level || 'Intermediate',
          bio: data.bio || '',
          phone: data.phone || '',
          city: data.city || '',
        });
        setAvatarPreview(data.avatar || null);
        setCoverPreview(data.cover || null);
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [userId, navigate]);

  const getCurrentUserAvatar = () => {
    if (avatarPreview) return avatarPreview;
    const encodedName = encodeURIComponent(
      (formData.name || userGamertag || 'U').substring(0, 2),
    );
    return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=80&rounded=true&bold=true&name=${encodedName}`;
  };

  // --- دوال مساعدة للصور ---
  const validateImageFile = (file) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (!validTypes.includes(file.type)) {
      alert('❌ يرجى اختيار صورة بصيغة JPG أو PNG أو GIF');
      return false;
    }
    if (file.size > maxSize) {
      alert('❌ حجم الصورة يجب أن لا يتجاوز 5 ميجابايت');
      return false;
    }
    return true;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateImageFile(file)) {
      e.target.value = '';
      return;
    }
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateImageFile(file)) {
      e.target.value = '';
      return;
    }
    setCoverFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setCoverPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const uploadImage = async (file, type) => {
    try {
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(2, 8);
      const fileExt = file.name.split('.').pop();
      const path = `${type}s/${userId}_${timestamp}_${randomId}.${fileExt}`;

      const { error } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true });

      if (error) throw error;

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(path);
      return publicUrl;
    } catch (error) {
      console.error('Upload error:', error);
      return null;
    }
  };

  const getLevelValue = (label) => {
    const found = levels.find((l) => l.label === label);
    return found ? found.value : 'Intermediate';
  };

  const getLevelLabel = (value) => {
    const found = levels.find((l) => l.value === value);
    return found ? found.label : 'متوسط';
  };

  const handleSave = async () => {
    // --- التحقق من الحقول ---
    if (!formData.name.trim()) {
      alert('❌ يرجى إدخال الاسم');
      return;
    }
    if (!formData.gamertag.trim()) {
      alert('❌ يرجى إدخال معرف اللاعب');
      return;
    }

    setSaving(true);
    try {
      let avatarUrl = userData?.avatar;
      let coverUrl = userData?.cover;

      if (avatarFile) {
        setUploading(true);
        const uploaded = await uploadImage(avatarFile, 'avatar');
        if (uploaded) avatarUrl = uploaded;
        else {
          alert('❌ فشل رفع الصورة الشخصية، تأكد من الإتصال');
          setSaving(false);
          setUploading(false);
          return;
        }
      }
      if (coverFile) {
        setUploading(true);
        const uploaded = await uploadImage(coverFile, 'cover');
        if (uploaded) coverUrl = uploaded;
        else {
          alert('❌ فشل رفع صورة الغلاف، تأكد من الإتصال');
          setSaving(false);
          setUploading(false);
          return;
        }
      }

      const levelValue = getLevelValue(formData.level);

      // حفظ البيانات محلياً أولاً كنسخة احتياطية
      const profileData = {
        name: formData.name.trim(),
        gamertag: formData.gamertag.trim(),
        age: formData.age ? parseInt(formData.age) : null,
        country: formData.country,
        level: levelValue,
        bio: formData.bio.trim(),
        avatar: avatarUrl,
        cover: coverUrl,
      };
      localStorage.setItem('profileBackup', JSON.stringify(profileData));

      // محاولة الحفظ في Supabase باستخدام الدالة الجاهزة
      const result = await updateUser(userId, profileData);

      if (!result.success) {
        console.error('Supabase update failed:', result.error);
        throw new Error(result.error || 'فشل تحديث قاعدة البيانات');
      }

      // تحديث SessionStorage
      sessionStorage.setItem('userGamertag', formData.gamertag.trim());
      sessionStorage.setItem('userName', formData.name.trim());
      if (avatarUrl) sessionStorage.setItem('userAvatar', avatarUrl);
      if (levelValue) sessionStorage.setItem('userLevel', levelValue);

      setEditMode(false);
      alert('✅ تم حفظ التغييرات بنجاح!');

      // تحديث البيانات المحلية من نتيجة الحفظ
      if (result.data) {
        const updated = result.data;
        setUserData(updated);
        setFormData((prev) => ({
          ...prev,
          name: updated.name || '',
          gamertag: updated.gamertag || '',
          email: updated.email || '',
          age: updated.age || '',
          country: updated.country || '🇪🇬 مصر',
          level: getLevelLabel(updated.level) || 'متوسط',
          bio: updated.bio || '',
          phone: updated.phone || '',
          city: updated.city || '',
        }));
        setAvatarPreview(updated.avatar || null);
        setCoverPreview(updated.cover || null);
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      const msg = (error?.message || error?.error_description || '').toLowerCase();
      if (msg.includes('row-level security') || msg.includes('rls') || msg.includes('violates row-level security') || msg.includes('new row violates')) {
        alert(
          '❌ خطأ في صلاحيات قاعدة البيانات (RLS).\n\n' +
          'لحل المشكلة، قم بالخطوات التالية:\n' +
          '1. افتح Supabase Dashboard\n' +
          '2. اذهب إلى Authentication > Policies\n' +
          '3. في جدول "users"، أضف Policy جديدة:\n' +
          '   - اسم: "Allow update for own uid"\n' +
          '   - نوع: UPDATE\n' +
          '   - USING: uid = auth.uid()\n' +
          '   - أو مؤقتاً: USING: true (للسماح للجميع)\n\n' +
          '⚠️ تم حفظ البيانات محلياً ولن تُفقد'
        );
      } else if (msg.includes('duplicate key') || msg.includes('already exists')) {
        alert('❌ معرف اللاعب موجود مسبقاً، يرجى اختيار معرف آخر');
      } else if (msg.includes('type') || msg.includes('column')) {
        alert('❌ خطأ في نوع البيانات. تأكد من صحة الحقول.');
      } else {
        alert('❌ حدث خطأ أثناء حفظ التغييرات: ' + msg);
      }
    } finally {
      setSaving(false);
      setUploading(false);
      setAvatarFile(null);
      setCoverFile(null);
    }
  };

  // إلغاء التعديل — إعادة تعيين البيانات إلى آخر محفوظة
  const handleCancelEdit = () => {
    if (userData) {
      setFormData({
        name: userData.name || '',
        gamertag: userData.gamertag || userGamertag || '',
        email: userData.email || '',
        age: userData.age || '',
        country: userData.country || '🇪🇬 مصر',
        level: getLevelLabel(userData.level) || 'متوسط',
        bio: userData.bio || '',
        phone: userData.phone || '',
        city: userData.city || '',
      });
      setAvatarPreview(userData.avatar || null);
      setCoverPreview(userData.cover || null);
    }
    setAvatarFile(null);
    setCoverFile(null);
    setEditMode(false);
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

  const handleLogout = async () => {
    await auth.signOut();
    sessionStorage.clear();
    navigate('/login');
  };

  const userStats = {
    totalPoints: userData?.total_points || 0,
    tournaments: userData?.tournaments?.length || 0,
    wins: userData?.wins || 0,
    matches: (userData?.wins || 0) + (userData?.losses || 0),
    winRate: userData?.win_rate || 0,
    ranking: userData?.ranking || 100,
    achievements: userData?.achievements?.length || 0,
  };

  const countries = [
    '🇩🇿 الجزائر',
    '🇲🇦 المغرب',
    '🇹🇳 تونس',
    '🇱🇾 ليبيا',
    '🇲🇷 موريتانيا',
    '🇪🇬 مصر',
    '🇸🇩 السودان',
    '🇸🇴 الصومال',
    '🇩🇯 جيبوتي',
    '🇰🇲 جزر القمر',
    '🇸🇦 السعودية',
    '🇦🇪 الإمارات',
    '🇰🇼 الكويت',
    '🇶🇦 قطر',
    '🇧🇭 البحرين',
    '🇴🇲 عمان',
    '🇾🇪 اليمن',
    '🇮🇶 العراق',
    '🇸🇾 سوريا',
    '🇯🇴 الأردن',
    '🇱🇧 لبنان',
    '🇵🇸 فلسطين',
  ];

  const levels = [
    { value: 'Beginner', label: 'مبتدئ' },
    { value: 'Intermediate', label: 'متوسط' },
    { value: 'Advanced', label: 'متقدم' },
    { value: 'Pro', label: 'محترف' },
  ];

  if (loading) {
    return (
      <div className="profile-loading">
        <div className="loading-spinner"></div>
        <p>جاري تحميل الملف الشخصي...</p>
      </div>
    );
  }

  return (
    <div
      className="profile-root"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="profile-overlay">
        {/* الهيدر العلوي */}
        <header className="profile-header">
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
            <span className="navbar-title">الملف الشخصي</span>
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

        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          userData={userData}
          userRole={userRole}
          activeMenu={activeMenu}
          onMenuClick={setActiveMenu}
          onLogout={handleLogout}
          menuItems={menuItems}
        />

        {/* المحتوى الرئيسي */}
        <main className="profile-main">
          {/* صورة الغلاف */}
          <div className="cover-section">
            <div
              className="cover-image"
              style={{
                backgroundImage: coverPreview
                  ? `url(${coverPreview})`
                  : 'linear-gradient(135deg, #8B5CF6, #4F46E5)',
              }}
            >
              {editMode && (
                <label className="change-cover-btn">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverChange}
                    hidden
                  />
                  <span>📷 تغيير صورة الخلفية</span>
                </label>
              )}
            </div>
          </div>

          {/* صورة الأفتار والمعلومات */}
          <div className="profile-info-section">
            <div className="profile-avatar-large">
              <img
                src={avatarPreview || getCurrentUserAvatar()}
                alt="Profile"
              />
              {editMode && (
                <label className="change-avatar-btn">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    hidden
                  />
                  <span>📷</span>
                </label>
              )}
            </div>

            <div className="profile-header-info">
              <div className="profile-name-section">
                <h1>{formData.name || userGamertag || 'اللاعب'}</h1>
                <p className="profile-gamertag">
                  @{formData.gamertag || userGamertag}
                </p>
              </div>
              <div className="profile-badges">
                <span className="badge">{getLevelLabel(getLevelValue(formData.level))}</span>
                <span className="badge">{formData.country}</span>
                <span className="badge">🏆 {userStats.tournaments} بطولة</span>
              </div>
              <button
                className="edit-profile-btn"
                onClick={() => setEditMode(!editMode)}
              >
                {editMode ? 'إلغاء' : '✏️ تعديل الملف'}
              </button>
            </div>
          </div>

          {/* إحصائيات سريعة */}
          <div className="stats-cards">
            <div className="stat-card-mini">
              <span className="stat-icon">🎯</span>
              <div>
                <span className="stat-number">{userStats.matches}</span>
                <span className="stat-label">مباراة</span>
              </div>
            </div>
            <div className="stat-card-mini">
              <span className="stat-icon">🏆</span>
              <div>
                <span className="stat-number">{userStats.wins}</span>
                <span className="stat-label">فوز</span>
              </div>
            </div>
            <div className="stat-card-mini">
              <span className="stat-icon">⭐</span>
              <div>
                <span className="stat-number">{userStats.winRate}%</span>
                <span className="stat-label">نسبة الفوز</span>
              </div>
            </div>
            <div className="stat-card-mini">
              <span className="stat-icon">🌍</span>
              <div>
                <span className="stat-number">#{userStats.ranking}</span>
                <span className="stat-label">الترتيب العالمي</span>
              </div>
            </div>
          </div>

          {/* معلومات شخصية */}
          <div className="info-card">
            <h2>ℹ️ معلومات شخصية</h2>
            <div className="info-grid">
              <div className="info-field">
                <label>الاسم الكامل</label>
                {editMode ? (
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                  />
                ) : (
                  <p>{formData.name || '—'}</p>
                )}
              </div>
              <div className="info-field">
                <label>معرف اللاعب</label>
                {editMode ? (
                  <input
                    type="text"
                    name="gamertag"
                    value={formData.gamertag}
                    onChange={handleInputChange}
                  />
                ) : (
                  <p>@{formData.gamertag || userGamertag}</p>
                )}
              </div>
              <div className="info-field">
                <label>البريد الإلكتروني</label>
                <p>{formData.email || '—'}</p>
              </div>
              <div className="info-field">
                <label>رقم الهاتف</label>
                {editMode ? (
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                  />
                ) : (
                  <p>{formData.phone || '—'}</p>
                )}
              </div>
              <div className="info-field">
                <label>العمر</label>
                {editMode ? (
                  <input
                    type="number"
                    name="age"
                    value={formData.age}
                    onChange={handleInputChange}
                  />
                ) : (
                  <p>{formData.age || '—'} سنة</p>
                )}
              </div>
              <div className="info-field">
                <label>المدينة</label>
                {editMode ? (
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                  />
                ) : (
                  <p>{formData.city || '—'}</p>
                )}
              </div>
              <div className="info-field">
                <label>الدولة</label>
                {editMode ? (
                  <select
                    name="country"
                    value={formData.country}
                    onChange={handleInputChange}
                  >
                    {countries.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                ) : (
                  <p>{formData.country}</p>
                )}
              </div>
              <div className="info-field">
                <label>المستوى</label>
                {editMode ? (
                  <select
                    name="level"
                    value={formData.level}
                    onChange={handleInputChange}
                  >
                    {levels.map((l) => (
                      <option key={l.value} value={l.label}>{l.label}</option>
                    ))}
                  </select>
                ) : (
                  <p>{getLevelLabel(getLevelValue(formData.level))}</p>
                )}
              </div>
            </div>
          </div>

          {/* نبذة عني */}
          <div className="bio-card">
            <h2>📝 نبذة عني</h2>
            {editMode ? (
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleInputChange}
                rows="4"
                placeholder="اكتب نبذة عن نفسك..."
              />
            ) : (
              <p>{formData.bio || 'لا توجد نبذة مضافة'}</p>
            )}
          </div>

          {/* أزرار الحفظ */}
          {editMode && (
            <div className="edit-actions">
              <button
                className="save-btn"
                onClick={handleSave}
                disabled={saving || uploading}
              >
                {saving || uploading ? 'جاري الحفظ...' : '💾 حفظ التغييرات'}
              </button>
              <button className="cancel-btn" onClick={handleCancelEdit}>
                ❌ إلغاء
              </button>
            </div>
          )}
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

export default Profile;
