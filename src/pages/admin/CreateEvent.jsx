// src/pages/admin/CreateEvent.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import AdminSidebar from '../../components/AdminSidebar';
import '../../styles/OwnerDashboard.css';
import '../../styles/app.css';

const CreateEvent = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [eventType, setEventType] = useState('official');
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editingTournamentId, setEditingTournamentId] = useState(null);
  const [existingTournaments, setExistingTournaments] = useState([]);
  const [activeTab, setActiveTab] = useState('create');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: '8 ball pool',
    start_date: '',
    end_date: '',
    location: '',
    max_players: 32,
    prize: '',
    rules: '',
    contact_info: '',
    rule_round_32: '',
    rule_round_16: '',
    rule_round_8: '',
    rule_quarter: '',
    rule_semi: '',
    rule_final: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const userId = sessionStorage.getItem('userId');
  const userRole = sessionStorage.getItem('userRole');

  useEffect(() => {
    if (!userId) {
      navigate('/login');
      return;
    }
    if (userRole !== 'owner' && userRole !== 'admin') {
      navigate('/dashboard');
      return;
    }

    const load = async () => {
      const { data: u } = await supabase
        .from('users')
        .select('name, gamertag, avatar')
        .eq('uid', userId)
        .single();
      if (u) setUserData(u);
      const { data: t } = await supabase
        .from('tournaments')
        .select('*')
        .eq('organizer_uid', userId)
        .order('created_at', { ascending: false });
      if (t) setExistingTournaments(t);
      setPageLoading(false);
    };
    load();
  }, [userId, userRole, navigate]);

  const stats =
    existingTournaments.length > 0
      ? {
          totalTournaments: existingTournaments.length,
          totalUsers: 0,
          pendingRequests: existingTournaments.reduce(
            (s, t) => s + (t.waiting_list?.length || 0),
            0,
          ),
        }
      : null;

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('حجم الصورة يجب أن لا يتجاوز 5 ميجابايت');
      return;
    }
    if (!file.type.startsWith('image/')) {
      alert('يرجى اختيار ملف صورة صالح');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
    setImageFile(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    setImageFile(null);
  };

  const uploadImage = async () => {
    if (!imageFile) return null;
    setUploading(true);
    try {
      const ext = imageFile.name.split('.').pop();
      const path = `tournaments/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from('tournaments')
        .upload(path, imageFile, { cacheControl: '3600', upsert: true });
      if (error) throw error;
      const {
        data: { publicUrl },
      } = supabase.storage.from('tournaments').getPublicUrl(path);
      return publicUrl;
    } catch (e) {
      console.error(e);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: '8 ball pool',
      start_date: '',
      end_date: '',
      location: '',
      max_players: 32,
      prize: '',
      rules: '',
      contact_info: '',
      rule_round_32: '',
      rule_round_16: '',
      rule_round_8: '',
      rule_quarter: '',
      rule_semi: '',
      rule_final: '',
    });
    setImagePreview(null);
    setImageFile(null);
    setEditMode(false);
    setEditingTournamentId(null);
    setEventType('official');
  };

  const loadForEdit = (t) => {
    setFormData({
      title: t.title || '',
      description: t.description || '',
      type: t.type || '8 ball pool',
      start_date: t.start_date || '',
      end_date: t.end_date || '',
      location: t.location || '',
      max_players: t.max_players || 32,
      prize: t.prize || '',
      rules: t.rules || '',
      contact_info: t.contact_info || '',
      rule_round_32: t.rule_round_32 || '',
      rule_round_16: t.rule_round_16 || '',
      rule_round_8: t.rule_round_8 || '',
      rule_quarter: t.rule_quarter || '',
      rule_semi: t.rule_semi || '',
      rule_final: t.rule_final || '',
    });
    setImagePreview(t.image || null);
    setImageFile(null);
    setEditingTournamentId(t.tournament_id || t.id);
    setEditMode(true);
    setEventType(t.status === 'active' ? 'friendly' : 'official');
    setActiveTab('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const imageUrl = imageFile
        ? await uploadImage()
        : editMode
          ? formData.image
          : null;
      const tid = `TOURNAMENT_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      if (editMode) {
        const updates = {
          title: formData.title,
          description: formData.description,
          type: formData.type,
          start_date: formData.start_date,
          end_date: formData.end_date,
          location: formData.location,
          max_players: parseInt(formData.max_players),
          prize: formData.prize,
          rules: formData.rules,
          contact_info: formData.contact_info,
          rule_round_32: formData.rule_round_32,
          rule_round_16: formData.rule_round_16,
          rule_round_8: formData.rule_round_8,
          rule_quarter: formData.rule_quarter,
          rule_semi: formData.rule_semi,
          rule_final: formData.rule_final,
          updated_at: new Date().toISOString(),
        };
        if (imageUrl) updates.image = imageUrl;
        const { error } = await supabase
          .from('tournaments')
          .update(updates)
          .eq('tournament_id', editingTournamentId);
        if (error) throw error;
        setExistingTournaments((prev) =>
          prev.map((t) =>
            (t.tournament_id || t.id) === editingTournamentId
              ? { ...t, ...updates }
              : t,
          ),
        );
        alert('✅ تم تحديث الفعالية بنجاح!');
      } else {
        const { error } = await supabase.from('tournaments').insert([
          {
            tournament_id: tid,
            title: formData.title,
            description: formData.description,
            status: eventType === 'friendly' ? 'active' : 'upcoming',
            type: formData.type,
            start_date: formData.start_date,
            end_date: formData.end_date,
            organizer: userData?.name || sessionStorage.getItem('userName'),
            organizer_uid: userId,
            prize: formData.prize,
            location: formData.location,
            max_players: parseInt(formData.max_players),
            current_players: 0,
            participants: [],
            registered_players: [],
            waiting_list: [],
            rules: formData.rules,
            contact_info: formData.contact_info,
            image: imageUrl,
            chat_room_id: `chat_${tid}`,
            rule_round_32: formData.rule_round_32,
            rule_round_16: formData.rule_round_16,
            rule_round_8: formData.rule_round_8,
            rule_quarter: formData.rule_quarter,
            rule_semi: formData.rule_semi,
            rule_final: formData.rule_final,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ]);
        if (error) throw error;
        setExistingTournaments((prev) => [
          { ...formData, tournament_id: tid, id: tid },
          ...prev,
        ]);
        alert('✅ تم إنشاء الفعالية بنجاح!');
      }
      resetForm();
    } catch (e) {
      console.error(e);
      alert('❌ حدث خطأ');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setLoading(true);
    try {
      const tid = deleteTarget.tournament_id || deleteTarget.id;
      const { error } = await supabase
        .from('tournaments')
        .delete()
        .eq('tournament_id', tid);
      if (error) throw error;
      setExistingTournaments((prev) =>
        prev.filter((t) => (t.tournament_id || t.id) !== tid),
      );
      setDeleteTarget(null);
    } catch (e) {
      console.error(e);
      alert('❌ فشل الحذف');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await auth.signOut();
    sessionStorage.clear();
    navigate('/login');
  };

  const eventTypes = [
    {
      id: 'official',
      name: 'بطولة رسمية',
      icon: '🏆',
      desc: 'بطولة رسمية بنظام التصنيف والنقاط',
      color: '#f5c518',
    },
    {
      id: 'event',
      name: 'فعالية',
      icon: '🎉',
      desc: 'فعالية ترفيهية مع جوائز',
      color: '#8B5CF6',
    },
    {
      id: 'friendly',
      name: 'مباريات ودية',
      icon: '🤝',
      desc: 'مباريات ودية بدون تصنيف',
      color: '#10b981',
    },
  ];

  const gameTypes = [
    { value: '8 ball pool', label: '8 بيل', icon: '🎱' },
    { value: '9 ball pool', label: '9 بيل', icon: '🎯' },
    { value: 'snooker', label: 'سنوكر', icon: '🎲' },
  ];

  const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 12,
    color: '#fff',
    fontSize: 14,
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block',
    fontSize: 13,
    fontWeight: 600,
    color: '#fff',
    marginBottom: 8,
  };

  const getAccent = () => {
    const t = eventTypes.find((x) => x.id === eventType);
    return t ? t.color : '#f5c518';
  };

  if (pageLoading) {
    return (
      <div
        className="owner-page"
        style={{
          background: '#0a0c14',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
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
                  ✨ إنشاء فعاليات
                </h2>
              </div>
              <div
                style={{
                  display: 'flex',
                  gap: 4,
                  background: 'rgba(255,255,255,0.04)',
                  borderRadius: 12,
                  padding: 3,
                }}
              >
                <button
                  onClick={() => {
                    setActiveTab('create');
                    resetForm();
                  }}
                  style={{
                    padding: '8px 16px',
                    background:
                      activeTab === 'create'
                        ? 'linear-gradient(135deg, #f5c518, #c9960c)'
                        : 'transparent',
                    border: 'none',
                    borderRadius: 10,
                    color:
                      activeTab === 'create' ? '#000' : 'rgba(255,255,255,0.5)',
                    fontSize: 13,
                    fontWeight: 700,
                    fontFamily: 'inherit',
                    cursor: 'pointer',
                  }}
                >
                  ✨ إنشاء
                </button>
                <button
                  onClick={() => setActiveTab('edit')}
                  style={{
                    padding: '8px 16px',
                    background:
                      activeTab === 'edit'
                        ? 'linear-gradient(135deg, #f5c518, #c9960c)'
                        : 'transparent',
                    border: 'none',
                    borderRadius: 10,
                    color:
                      activeTab === 'edit' ? '#000' : 'rgba(255,255,255,0.5)',
                    fontSize: 13,
                    fontWeight: 700,
                    fontFamily: 'inherit',
                    cursor: 'pointer',
                  }}
                >
                  ✏️ تعديل
                </button>
              </div>
              <div style={{ width: 40 }} />
            </header>

            <div className="owner-content">
              {/* ===== قائمة التعديل ===== */}
              {activeTab === 'edit' && (
                <div className="owner-chat-panel" style={{ marginBottom: 24 }}>
                  <div
                    style={{
                      padding: '16px 20px',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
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
                      ✏️ تعديل الفعاليات
                    </h3>
                    <span
                      style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}
                    >
                      {existingTournaments.length} فعالية
                    </span>
                  </div>
                  {existingTournaments.length === 0 ? (
                    <div className="ocp-empty">
                      <span className="ocp-empty-icon">📭</span>
                      <p>لا توجد فعاليات مضافة بعد</p>
                      <span className="ocp-empty-sub">
                        استخدم قسم "إنشاء" لإضافة فعاليات جديدة
                      </span>
                    </div>
                  ) : (
                    <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                      {existingTournaments.map((t) => {
                        const st =
                          t.status === 'active'
                            ? {
                                bg: 'rgba(46,204,113,0.12)',
                                color: '#2ecc71',
                                label: 'نشطة',
                              }
                            : t.status === 'completed'
                              ? {
                                  bg: 'rgba(255,255,255,0.05)',
                                  color: 'rgba(255,255,255,0.4)',
                                  label: 'منتهية',
                                }
                              : {
                                  bg: 'rgba(245,197,24,0.1)',
                                  color: '#f5c518',
                                  label: 'قادمة',
                                };
                        return (
                          <div
                            key={t.id}
                            className="owner-list-item"
                            onClick={() => loadForEdit(t)}
                          >
                            <span style={{ fontSize: 28, flexShrink: 0 }}>
                              🏆
                            </span>
                            <div className="owner-list-user-info">
                              <div className="owner-list-user-name">
                                {t.title}
                              </div>
                              <div className="owner-list-user-gamertag">
                                {t.start_date || 'تاريخ غير محدد'} •{' '}
                                {t.location || 'عبر الإنترنت'}
                              </div>
                            </div>
                            <div
                              className="owner-list-badge"
                              style={{ background: st.bg, color: st.color }}
                            >
                              {st.label}
                            </div>
                            <div className="owner-list-points">
                              {t.prize || '—'}
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(t);
                              }}
                              style={{
                                width: 36,
                                height: 36,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'rgba(239,68,68,0.08)',
                                border: '1px solid rgba(239,68,68,0.15)',
                                borderRadius: 10,
                                color: '#ef4444',
                                fontSize: 16,
                                cursor: 'pointer',
                                flexShrink: 0,
                              }}
                            >
                              🗑️
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ===== الإنشاء ===== */}
              {activeTab === 'create' && (
                <>
                  {/* اختيار النوع */}
                  {!editMode && (
                    <div style={{ marginBottom: 24 }}>
                      <h2
                        style={{
                          fontSize: 24,
                          fontWeight: 700,
                          color: '#fff',
                          marginBottom: 8,
                        }}
                      >
                        ✨ إنشاء فعالية جديدة
                      </h2>
                      <p
                        style={{
                          fontSize: 14,
                          color: 'rgba(255,255,255,0.6)',
                          marginBottom: 24,
                        }}
                      >
                        حدد نوع الفعالية التي تريد إنشاءها
                      </p>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns:
                            'repeat(auto-fit, minmax(200px, 1fr))',
                          gap: 16,
                        }}
                      >
                        {eventTypes.map((type) => (
                          <div
                            key={type.id}
                            onClick={() => setEventType(type.id)}
                            style={{
                              padding: 24,
                              cursor: 'pointer',
                              borderRadius: 20,
                              textAlign: 'center',
                              background:
                                eventType === type.id
                                  ? `linear-gradient(135deg, ${type.color}20, transparent)`
                                  : 'rgba(15,20,35,0.95)',
                              border: `2px solid ${eventType === type.id ? type.color : 'rgba(255,255,255,0.08)'}`,
                              transition: 'all 0.2s',
                            }}
                          >
                            <div style={{ fontSize: 48, marginBottom: 12 }}>
                              {type.icon}
                            </div>
                            <h3
                              style={{
                                fontSize: 18,
                                fontWeight: 700,
                                color: '#fff',
                                marginBottom: 8,
                              }}
                            >
                              {type.name}
                            </h3>
                            <p
                              style={{
                                fontSize: 12,
                                color: 'rgba(255,255,255,0.5)',
                              }}
                            >
                              {type.desc}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* النموذج */}
                  <form onSubmit={handleSubmit}>
                    <div
                      className="owner-chat-panel"
                      style={{ padding: 24, marginBottom: 24 }}
                    >
                      {editMode && (
                        <h3
                          style={{
                            fontSize: 20,
                            fontWeight: 700,
                            color: '#fff',
                            marginBottom: 20,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <span>
                            {eventTypes.find((t) => t.id === eventType)?.icon}
                          </span>
                          <span>
                            ✏️ تعديل{' '}
                            {eventTypes.find((t) => t.id === eventType)?.name}
                          </span>
                        </h3>
                      )}

                      {/* الصورة */}
                      <div style={{ marginBottom: 20 }}>
                        <label style={labelStyle}>صورة البطولة</label>
                        <div
                          style={{
                            display: 'flex',
                            gap: 16,
                            alignItems: 'flex-start',
                            flexWrap: 'wrap',
                          }}
                        >
                          {imagePreview ? (
                            <div
                              style={{
                                position: 'relative',
                                width: 120,
                                height: 120,
                                borderRadius: 16,
                                overflow: 'hidden',
                                border: `2px solid ${getAccent()}`,
                              }}
                            >
                              <img
                                src={imagePreview}
                                alt=""
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                }}
                              />
                              <button
                                type="button"
                                onClick={removeImage}
                                style={{
                                  position: 'absolute',
                                  top: 4,
                                  right: 4,
                                  width: 28,
                                  height: 28,
                                  background: 'rgba(0,0,0,0.7)',
                                  border: 'none',
                                  borderRadius: '50%',
                                  color: '#fff',
                                  cursor: 'pointer',
                                  fontSize: 14,
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <label
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 120,
                                height: 120,
                                background: 'rgba(255,255,255,0.05)',
                                border: `2px dashed ${getAccent()}66`,
                                borderRadius: 16,
                                cursor: 'pointer',
                              }}
                            >
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageSelect}
                                hidden
                              />
                              <span style={{ fontSize: 32, marginBottom: 8 }}>
                                📸
                              </span>
                              <span
                                style={{
                                  fontSize: 11,
                                  color: 'rgba(255,255,255,0.6)',
                                }}
                              >
                                اختر صورة
                              </span>
                            </label>
                          )}
                          <div>
                            <p
                              style={{
                                fontSize: 12,
                                color: 'rgba(255,255,255,0.5)',
                              }}
                            >
                              يُفضل استخدام صورة بحجم 800x400 بكسل
                            </p>
                            <p
                              style={{
                                fontSize: 12,
                                color: 'rgba(255,255,255,0.5)',
                              }}
                            >
                              الصيغ المدعومة: JPG, PNG (حد أقصى 5MB)
                            </p>
                          </div>
                        </div>
                      </div>

                      <div style={{ marginBottom: 16 }}>
                        <label style={labelStyle}>
                          عنوان الفعالية{' '}
                          <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          name="title"
                          placeholder="مثال: بطولة كيمو العالمية"
                          value={formData.title}
                          onChange={handleChange}
                          required
                          style={inputStyle}
                        />
                      </div>

                      <div style={{ marginBottom: 16 }}>
                        <label style={labelStyle}>وصف الفعالية</label>
                        <textarea
                          name="description"
                          rows="3"
                          placeholder="وصف تفصيلي للفعالية..."
                          value={formData.description}
                          onChange={handleChange}
                          style={{ ...inputStyle, resize: 'vertical' }}
                        />
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns:
                            'repeat(auto-fit, minmax(200px, 1fr))',
                          gap: 16,
                          marginBottom: 16,
                        }}
                      >
                        <div>
                          <label style={labelStyle}>نوع اللعبة</label>
                          <select
                            name="type"
                            value={formData.type}
                            onChange={handleChange}
                            style={inputStyle}
                          >
                            {gameTypes.map((g) => (
                              <option key={g.value} value={g.value}>
                                {g.icon} {g.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={labelStyle}>الموقع</label>
                          <input
                            type="text"
                            name="location"
                            placeholder="المكان أو عبر الإنترنت"
                            value={formData.location}
                            onChange={handleChange}
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>
                            تاريخ البدء{' '}
                            <span style={{ color: '#ef4444' }}>*</span>
                          </label>
                          <input
                            type="date"
                            name="start_date"
                            value={formData.start_date}
                            onChange={handleChange}
                            required
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>تاريخ الانتهاء</label>
                          <input
                            type="date"
                            name="end_date"
                            value={formData.end_date}
                            onChange={handleChange}
                            style={inputStyle}
                          />
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns:
                            'repeat(auto-fit, minmax(200px, 1fr))',
                          gap: 16,
                          marginBottom: 16,
                        }}
                      >
                        <div>
                          <label style={labelStyle}>الحد الأقصى للاعبين</label>
                          <select
                            name="max_players"
                            value={formData.max_players}
                            onChange={handleChange}
                            style={inputStyle}
                          >
                            {[8, 16, 32, 64, 128].map((n) => (
                              <option key={n} value={n}>
                                {n} لاعب
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={labelStyle}>الجائزة</label>
                          <input
                            type="text"
                            name="prize"
                            placeholder="المجموع الكلي للنقاط"
                            value={formData.prize}
                            onChange={handleChange}
                            style={inputStyle}
                          />
                        </div>
                      </div>

                      <div style={{ marginBottom: 16 }}>
                        <label style={labelStyle}>
                          القوانين العامة والشروط
                        </label>
                        <textarea
                          name="rules"
                          rows="3"
                          placeholder="قوانين وشروط المشاركة العامة..."
                          value={formData.rules}
                          onChange={handleChange}
                          style={{ ...inputStyle, resize: 'vertical' }}
                        />
                      </div>

                      {/* قوانين المراحل */}
                      <div
                        style={{
                          marginBottom: 16,
                          background: 'rgba(245,197,24,0.03)',
                          border: '1px solid rgba(245,197,24,0.08)',
                          borderRadius: 16,
                          padding: 16,
                        }}
                      >
                        <label
                          style={{
                            ...labelStyle,
                            color: '#f5c518',
                            fontSize: 14,
                            marginBottom: 12,
                          }}
                        >
                          📜 قوانين خاصة بكل مرحلة
                        </label>
                        <p
                          style={{
                            fontSize: 12,
                            color: 'rgba(255,255,255,0.4)',
                            marginBottom: 16,
                          }}
                        >
                          اكتب القوانين الخاصة بكل مرحلة (اختياري)
                        </p>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          {[
                            {
                              key: 'rule_round_32',
                              label: 'دوري الـ 32',
                              icon: '1️⃣',
                            },
                            {
                              key: 'rule_round_16',
                              label: 'دوري الـ 16',
                              icon: '2️⃣',
                            },
                            {
                              key: 'rule_round_8',
                              label: 'دوري الثمانية',
                              icon: '3️⃣',
                            },
                            {
                              key: 'rule_quarter',
                              label: 'ربع النهائي',
                              icon: '4️⃣',
                            },
                            {
                              key: 'rule_semi',
                              label: 'نصف النهائي',
                              icon: '5️⃣',
                            },
                            { key: 'rule_final', label: 'النهائي', icon: '🏆' },
                          ].map((stage) => (
                            <div
                              key={stage.key}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                                background: 'rgba(255,255,255,0.02)',
                                borderRadius: 12,
                                padding: '8px 12px',
                                border: '1px solid rgba(255,255,255,0.04)',
                              }}
                            >
                              <span style={{ fontSize: 18, flexShrink: 0 }}>
                                {stage.icon}
                              </span>
                              <span
                                style={{
                                  fontSize: 12,
                                  fontWeight: 700,
                                  color: 'rgba(255,255,255,0.6)',
                                  minWidth: 90,
                                  flexShrink: 0,
                                }}
                              >
                                {stage.label}
                              </span>
                              <input
                                type="text"
                                name={stage.key}
                                placeholder={`قوانين ${stage.label}...`}
                                value={formData[stage.key]}
                                onChange={handleChange}
                                style={{
                                  flex: 1,
                                  padding: '8px 12px',
                                  background: 'rgba(255,255,255,0.03)',
                                  border: '1px solid rgba(255,255,255,0.05)',
                                  borderRadius: 8,
                                  color: '#fff',
                                  fontSize: 13,
                                  fontFamily: 'inherit',
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div style={{ marginBottom: 16 }}>
                        <label style={labelStyle}>معلومات التواصل</label>
                        <input
                          type="text"
                          name="contact_info"
                          placeholder="للاستفسارات (واتساب، تليجرام، إيميل)"
                          value={formData.contact_info}
                          onChange={handleChange}
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 16 }}>
                      <button
                        type="button"
                        onClick={() => {
                          if (editMode) resetForm();
                          else setActiveTab('edit');
                        }}
                        style={{
                          flex: 1,
                          padding: '14px',
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          borderRadius: 40,
                          color: '#fff',
                          fontSize: 16,
                          fontWeight: 600,
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                        }}
                      >
                        {editMode ? '← إلغاء' : '← رجوع'}
                      </button>
                      <button
                        type="submit"
                        disabled={loading || uploading}
                        style={{
                          flex: 1,
                          padding: '14px',
                          border: 'none',
                          borderRadius: 40,
                          background: `linear-gradient(135deg, ${getAccent()}, ${getAccent()}cc)`,
                          color: '#000',
                          fontSize: 16,
                          fontWeight: 700,
                          fontFamily: 'inherit',
                          cursor:
                            loading || uploading ? 'not-allowed' : 'pointer',
                          opacity: loading || uploading ? 0.6 : 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                        }}
                      >
                        {loading || uploading ? (
                          <>
                            <span className="spinner-small" />
                            {uploading
                              ? 'جاري رفع الصورة...'
                              : editMode
                                ? 'جاري التحديث...'
                                : 'جاري الإنشاء...'}
                          </>
                        ) : editMode ? (
                          `✅ تحديث`
                        ) : (
                          `✨ إنشاء`
                        )}
                      </button>
                    </div>

                    {editMode && (
                      <div
                        style={{
                          marginTop: 16,
                          padding: '12px 16px',
                          background: 'rgba(245,197,24,0.06)',
                          border: '1px solid rgba(245,197,24,0.1)',
                          borderRadius: 12,
                          textAlign: 'center',
                        }}
                      >
                        <p
                          style={{
                            fontSize: 12,
                            color: 'rgba(255,255,255,0.5)',
                          }}
                        >
                          ✏️ أنت الآن في وضع التعديل. بعد الحفظ، سيتم تحديث
                          بيانات الفعالية فوراً.
                        </p>
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>
          </main>
        </div>

        {/* تأكيد الحذف */}
        {deleteTarget && (
          <div
            onClick={() => setDeleteTarget(null)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.7)',
              zIndex: 2000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'rgba(12,15,28,0.995)',
                border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: 24,
                padding: 28,
                maxWidth: 380,
                width: '100%',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 48, marginBottom: 12 }}>⚠️</div>
              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: '#fff',
                  marginBottom: 8,
                }}
              >
                تأكيد الحذف
              </h3>
              <p
                style={{
                  fontSize: 13,
                  color: 'rgba(255,255,255,0.5)',
                  lineHeight: 1.6,
                  marginBottom: 8,
                }}
              >
                هل أنت متأكد من حذف الفعالية
                <br />
                <strong style={{ color: '#f5c518' }}>
                  "{deleteTarget?.title}"
                </strong>
                ؟
              </p>
              <p
                style={{
                  fontSize: 11,
                  color: 'rgba(239,68,68,0.6)',
                  marginBottom: 24,
                }}
              >
                🚨 هذا الإجراء لا يمكن التراجع عنه
              </p>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  onClick={() => setDeleteTarget(null)}
                  style={{
                    flex: 1,
                    padding: '12px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 12,
                    color: '#fff',
                    fontSize: 14,
                    fontWeight: 700,
                    fontFamily: 'inherit',
                    cursor: 'pointer',
                  }}
                >
                  إلغاء
                </button>
                <button
                  onClick={handleDelete}
                  disabled={loading}
                  style={{
                    flex: 1,
                    padding: '12px',
                    background: loading
                      ? 'rgba(239,68,68,0.3)'
                      : 'rgba(239,68,68,0.12)',
                    border: '1px solid rgba(239,68,68,0.2)',
                    borderRadius: 12,
                    color: loading ? 'rgba(255,255,255,0.3)' : '#ef4444',
                    fontSize: 14,
                    fontWeight: 700,
                    fontFamily: 'inherit',
                    cursor: loading ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loading ? 'جاري الحذف...' : '🗑️ تأكيد الحذف'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateEvent;
